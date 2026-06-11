/** Ativo apenas quando `NODE_ENV=development`. */
export function isDevApiLoggingEnabled(): boolean {
  return (process.env.NODE_ENV ?? 'development') === 'development';
}

const SENSITIVE_KEYS = new Set([
  'senha',
  'password',
  'senha_hash',
  'token',
  'authorization',
]);

export interface DevApiLogErrorDetail {
  message: string;
  errors?: unknown;
}

export interface DevApiLogEntry {
  method: string;
  path: string;
  status: number;
  durationMs: number;
  ok: boolean;
  userId?: number;
  requestBody?: unknown;
  responseBody?: unknown;
  error?: DevApiLogErrorDetail;
}

function redactSensitive(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(redactSensitive);
  if (typeof value !== 'object') return value;

  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      result[key] = '[REDACTED]';
    } else {
      result[key] = redactSensitive(val);
    }
  }
  return result;
}

export function extractErrorDetail(body: unknown): DevApiLogErrorDetail | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const record = body as Record<string, unknown>;
  if (typeof record.message !== 'string') return undefined;
  return {
    message: record.message,
    ...(record.errors !== undefined ? { errors: record.errors } : {}),
  };
}

function statusLabel(status: number): string {
  if (status >= 500) return 'ERROR';
  if (status >= 400) return 'FAIL';
  return 'OK';
}

/** Imprime log estruturado da requisição HTTP (somente dev). */
export function logDevApiRequest(entry: DevApiLogEntry): void {
  if (!isDevApiLoggingEnabled()) return;

  const label = statusLabel(entry.status);
  const user = entry.userId !== undefined ? ` user=${entry.userId}` : '';
  const line = `[API ${label}] ${entry.method} ${entry.path} → ${entry.status} (${entry.durationMs}ms)${user}`;

  if (entry.ok) {
    console.log(line);
    return;
  }

  console.error(line);
  if (entry.error) {
    console.error(`  message: ${entry.error.message}`);
    if (entry.error.errors !== undefined) {
      console.error('  errors:', entry.error.errors);
    }
  } else if (entry.responseBody !== undefined) {
    console.error('  response:', entry.responseBody);
  }
}

export function sanitizeBodyForLog(body: unknown): unknown {
  return redactSensitive(body);
}

export function parseResponseBody(raw: unknown): unknown {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw === 'object') return sanitizeBodyForLog(raw);
  if (typeof raw !== 'string') return raw;
  try {
    return sanitizeBodyForLog(JSON.parse(raw));
  } catch {
    return raw.length > 500 ? `${raw.slice(0, 500)}…` : raw;
  }
}
