/**
 * Testa conexão com PostgreSQL (container Docker ou instância local).
 * Uso: cd backend && npm run db:test
 *
 * Lê `backend/.env` (copie de `.env.example`).
 */
import { config } from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getDatabaseTarget,
  isConnectionRefusedError,
  isTcpPortOpen,
  printDatabaseStartupHelp,
} from '../src/shared/database/check_database_preflight.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.resolve(__dirname, '..', '.env') });

async function main(): Promise<void> {
  const target = getDatabaseTarget();

  console.log('Testando conexão PostgreSQL…');
  console.log(`  Alvo: ${target.display}`);

  const portOpen = await isTcpPortOpen(target.host, target.port);
  if (!portOpen) {
    await printDatabaseStartupHelp({ target });
    process.exit(1);
  }

  const { default: sequelize } = await import('../src/shared/config/database.js');

  try {
    await sequelize.authenticate();

    const [rows] = await sequelize.query<{
      db: string;
      version: string;
    }>('SELECT current_database() AS db, version() AS version');

    const row = rows[0];
    console.log('Conexão OK.');
    if (row) {
      console.log(`  Banco: ${row.db}`);
      console.log(`  ${row.version}`);
    }

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    if (isConnectionRefusedError(error)) {
      await printDatabaseStartupHelp({ target, sequelizeError: error });
    } else {
      console.error('Falha na conexão.');
      console.error(error);
      console.error('\nVerifique usuário, senha e nome do banco em backend/.env');
    }
    process.exit(1);
  }
}

main();
