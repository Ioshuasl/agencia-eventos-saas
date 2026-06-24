import { execFile } from 'node:child_process';
import net from 'node:net';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface DatabaseTarget {
  host: string;
  port: number;
  database: string;
  display: string;
}

type DockerState = 'running' | 'stopped' | 'missing' | 'unavailable';

const DEFAULT_CONTAINER = process.env.DB_CONTAINER_NAME ?? 'oppus-postgres';

function maskDatabaseUrl(url: string): string {
  return url.replace(/:([^:@/]+)@/, ':***@');
}

export function getDatabaseTarget(): DatabaseTarget {
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    try {
      const parsed = new URL(databaseUrl);
      return {
        host: parsed.hostname || 'localhost',
        port: Number(parsed.port || 5432),
        database: parsed.pathname.replace(/^\//, '') || 'oppus',
        display: maskDatabaseUrl(databaseUrl),
      };
    } catch {
      // fallback para DB_* abaixo
    }
  }

  const host = process.env.DB_HOST ?? 'localhost';
  const port = Number(process.env.DB_PORT ?? 5432);
  const database = process.env.DB_NAME ?? 'oppus';

  return {
    host,
    port,
    database,
    display: `${host}:${port}/${database}`,
  };
}

export function isTcpPortOpen(host: string, port: number, timeoutMs = 2500): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    const finish = (ok: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(ok);
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

function isDockerDaemonUnavailable(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes('dockerDesktopLinuxEngine') ||
    msg.includes('cannot find the file specified') ||
    msg.includes('The system cannot find the file specified')
  );
}

async function inspectDockerContainer(name: string): Promise<{ state: DockerState; statusLine?: string }> {
  try {
    const { stdout } = await execFileAsync(
      'docker',
      ['ps', '-a', '--filter', `name=^/${name}$`, '--format', '{{.Names}}|{{.Status}}'],
      { timeout: 8000, windowsHide: true },
    );

    const line = stdout
      .trim()
      .split('\n')
      .find((entry) => entry.startsWith(`${name}|`));

    if (!line) {
      return { state: 'missing' };
    }

    const statusLine = line.slice(name.length + 1);
    if (/^Up\b/i.test(statusLine)) {
      return { state: 'running', statusLine };
    }

    return { state: 'stopped', statusLine };
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return { state: 'unavailable' };
    }
    if (isDockerDaemonUnavailable(error)) {
      return { state: 'unavailable' };
    }
    return { state: 'unavailable' };
  }
}

export function isConnectionRefusedError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  const parent = error as { parent?: { code?: string }; original?: { code?: string } };

  return (
    message.includes('ECONNREFUSED') ||
    parent.parent?.code === 'ECONNREFUSED' ||
    parent.original?.code === 'ECONNREFUSED'
  );
}

export async function printDatabaseStartupHelp(options?: {
  target?: DatabaseTarget;
  sequelizeError?: unknown;
}): Promise<void> {
  const target = options?.target ?? getDatabaseTarget();
  const container = DEFAULT_CONTAINER;
  const docker = await inspectDockerContainer(container);

  const lines: string[] = [
    '',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    '  PostgreSQL indisponível — Oppus API não iniciou',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    '',
    `  Alvo: ${target.display}`,
    '',
  ];

  if (docker.state === 'stopped') {
    lines.push(`  O container Docker "${container}" existe, mas está parado (${docker.statusLine}).`);
    lines.push('');
    lines.push(`    docker start ${container}`);
  } else if (docker.state === 'running') {
    lines.push(`  O container "${container}" está em execução, mas ${target.host}:${target.port} não responde.`);
    lines.push('  Aguarde alguns segundos ou confira DB_PORT / DATABASE_URL no backend/.env.');
  } else if (docker.state === 'missing') {
    lines.push(`  Container Docker "${container}" não encontrado.`);
    lines.push('');
    lines.push('  Crie o banco (PowerShell):');
    lines.push('    docker run -d `');
    lines.push(`      --name ${container} `);
    lines.push('      -e POSTGRES_USER=postgres `');
    lines.push('      -e POSTGRES_PASSWORD=postgres `');
    lines.push('      -e POSTGRES_DB=oppus `');
    lines.push('      -p 5432:5432 `');
    lines.push('      -v oppus_pgdata:/var/lib/postgresql/data `');
    lines.push('      postgres:16-alpine');
  } else {
    lines.push('  Docker não respondeu (Docker Desktop fechado ou CLI ausente).');
    lines.push('');
    lines.push('  1. Abra o Docker Desktop');
    lines.push(`  2. docker start ${container}`);
  }

  lines.push('');
  lines.push('  Testar conexão: npm run db:test');
  lines.push('  Documentação: modelagem_db.md (PostgreSQL local / Docker)');
  lines.push('');

  if (options?.sequelizeError) {
    const detail =
      options.sequelizeError instanceof Error
        ? options.sequelizeError.message
        : String(options.sequelizeError);
    lines.push('  Detalhe técnico:');
    lines.push(`    ${detail}`);
    lines.push('');
  }

  console.error(lines.join('\n'));
}

export async function assertDatabaseAvailable(): Promise<void> {
  if (process.env.NODE_ENV === 'test') {
    return;
  }

  const target = getDatabaseTarget();
  const portOpen = await isTcpPortOpen(target.host, target.port);

  if (!portOpen) {
    await printDatabaseStartupHelp({ target });
    process.exit(1);
  }
}
