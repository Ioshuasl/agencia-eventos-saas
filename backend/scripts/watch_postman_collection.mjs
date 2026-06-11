/**
 * Observa alterações em postman/*.json e sincroniza automaticamente com a Postman API.
 *
 * Uso: npm run postman:watch
 * Requer POSTMAN_API_KEY em backend/.env
 *
 * Debounce padrão: 2s após a última gravação do arquivo.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLLECTION_FILE, syncPostmanCollection } from './postman_sync_lib.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.join(__dirname, '..', '..');
const POSTMAN_DIR = path.join(REPO_ROOT, 'postman');

const DEBOUNCE_MS = Number(process.env.POSTMAN_WATCH_DEBOUNCE_MS ?? 2000);
const WATCH_FILES = [
  COLLECTION_FILE,
  path.join(POSTMAN_DIR, 'Oppus-Apii.postman_environment.json'),
];

let debounceTimer = null;
let syncing = false;
let pending = false;

async function runSync(reason) {
  if (syncing) {
    pending = true;
    return;
  }

  syncing = true;
  pending = false;

  try {
    const result = await syncPostmanCollection({ silent: false });
    console.log(`[postman:watch] Sync OK (${reason}) — ${result.action} ${result.name}`);
  } catch (err) {
    const detail = err.response?.data ?? err.message;
    console.error(`[postman:watch] Sync falhou (${reason}):`, detail);
  } finally {
    syncing = false;
    if (pending) {
      void runSync('pendente');
    }
  }
}

function scheduleSync(reason) {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void runSync(reason);
  }, DEBOUNCE_MS);
}

function watchFile(filePath) {
  if (!fs.existsSync(filePath)) {
    console.warn(`[postman:watch] Arquivo não encontrado (ignorado): ${filePath}`);
    return;
  }

  fs.watch(filePath, { persistent: true }, (eventType) => {
    if (eventType !== 'change' && eventType !== 'rename') return;
    scheduleSync(path.basename(filePath));
  });

  console.log(`[postman:watch] Observando: ${filePath}`);
}

console.log(`[postman:watch] Iniciado (debounce ${DEBOUNCE_MS}ms). Ctrl+C para parar.`);

for (const file of WATCH_FILES) {
  watchFile(file);
}

void runSync('inicial');

process.on('SIGINT', () => {
  console.log('\n[postman:watch] Encerrado.');
  process.exit(0);
});
