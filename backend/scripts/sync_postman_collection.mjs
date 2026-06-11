/**
 * Sincroniza postman/Oppus-Apii.postman_collection.json com a Postman API.
 *
 * Uso: npm run postman:sync
 * Watch contínuo: npm run postman:watch
 */
import { syncPostmanCollection } from './postman_sync_lib.mjs';

syncPostmanCollection().catch((err) => {
  const detail = err.response?.data ?? err.message;
  console.error('Falha ao sincronizar Postman:', detail);
  process.exit(1);
});
