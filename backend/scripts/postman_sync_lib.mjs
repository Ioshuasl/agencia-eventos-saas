/**
 * Biblioteca compartilhada — sync Postman API ↔ postman/Oppus-Apii.postman_collection.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import axios from 'axios';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.join(__dirname, '..');
const REPO_ROOT = path.join(BACKEND_ROOT, '..');

dotenv.config({ path: path.join(BACKEND_ROOT, '.env') });

export const COLLECTION_FILE = path.join(REPO_ROOT, 'postman', 'Oppus-Apii.postman_collection.json');
export const CONFIG_FILE = path.join(REPO_ROOT, 'postman', 'postman.config.json');
export const POSTMAN_API = 'https://api.getpostman.com';

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeConfig(config) {
  fs.writeFileSync(CONFIG_FILE, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
}

/**
 * @returns {Promise<{ action: 'created' | 'updated', uid: string, name: string }>}
 */
export async function syncPostmanCollection(options = {}) {
  const { apiKey = process.env.POSTMAN_API_KEY, silent = false } = options;

  if (!apiKey) {
    throw new Error('Defina POSTMAN_API_KEY em backend/.env');
  }

  if (!fs.existsSync(COLLECTION_FILE)) {
    throw new Error(`Coleção não encontrada: ${COLLECTION_FILE}`);
  }

  const collection = readJson(COLLECTION_FILE);
  const config = fs.existsSync(CONFIG_FILE)
    ? readJson(CONFIG_FILE)
    : { collectionName: collection.info?.name ?? 'Oppus Apii', collectionUid: '' };

  const collectionUid =
    process.env.POSTMAN_COLLECTION_UID?.trim() || config.collectionUid?.trim() || '';

  const headers = {
    'X-Api-Key': apiKey,
    'Content-Type': 'application/json',
  };

  const workspaceId = process.env.POSTMAN_WORKSPACE_ID?.trim();

  if (collectionUid) {
    const url = `${POSTMAN_API}/collections/${collectionUid}`;
    await axios.put(url, { collection }, { headers });
    const name = collection.info?.name ?? 'Oppus Apii';
    if (!silent) {
      console.log(`[postman] Coleção atualizada: ${name} (${collectionUid})`);
    }
    return { action: 'updated', uid: collectionUid, name };
  }

  const url = workspaceId
    ? `${POSTMAN_API}/collections?workspace=${workspaceId}`
    : `${POSTMAN_API}/collections`;

  const { data } = await axios.post(url, { collection }, { headers });
  const newUid = data?.collection?.uid;

  if (!newUid) {
    throw new Error(`Resposta inesperada da Postman API: ${JSON.stringify(data)}`);
  }

  writeConfig({
    collectionName: collection.info.name,
    collectionUid: newUid,
  });

  if (!silent) {
    console.log(`[postman] Coleção criada: ${collection.info.name}`);
    console.log(`[postman] UID: ${newUid}`);
    console.log('[postman] Salvo em postman/postman.config.json');
  }

  return { action: 'created', uid: newUid, name: collection.info?.name ?? 'Oppus Apii' };
}
