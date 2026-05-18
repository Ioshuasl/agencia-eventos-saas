/**
 * Testa conexão com PostgreSQL (container Docker ou instância local).
 * Uso: cd backend && npm run db:test
 *
 * Lê `backend/.env` (copie de `.env.example`).
 */
import { config } from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.resolve(__dirname, '..', '.env') });

function maskDatabaseUrl(url: string | undefined): string {
  if (!url) return '(não definido — usando DB_HOST/DB_PORT/…)';
  return url.replace(/:([^:@/]+)@/, ':***@');
}

async function main(): Promise<void> {
  const { default: sequelize } = await import('../src/shared/config/database.js');

  const target =
    process.env.DATABASE_URL ??
    `${process.env.DB_HOST ?? 'localhost'}:${process.env.DB_PORT ?? 5432}/${process.env.DB_NAME ?? 'oppus'}`;

  console.log('Testando conexão PostgreSQL…');
  console.log(`  Alvo: ${maskDatabaseUrl(process.env.DATABASE_URL) || target}`);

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
    console.error('Falha na conexão.');
    console.error(error);
    console.error('\nDicas:');
    console.error('  1. Container rodando? Ver modelagem_db.md (docker run oppus-postgres)');
    console.error('  2. Arquivo backend/.env existe e DATABASE_URL está correto?');
    process.exit(1);
  }
}

main();
