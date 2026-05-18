/**
 * Armazenamento de arquivos (S3).
 * Uso nos módulos: `import { uploadToS3, deleteFromS3 } from '../../shared/integrations/storage/index.js'`
 */
export type {
  MulterMemoryFile,
  ObjectStreamResult,
  StorageUploadResult,
} from './storage_types.js';

export {
  deleteFile,
  deleteFileByUrl,
  deleteFromS3,
  fileExistsByObjectName,
  fileExistsByUrl,
  getDownloadUrl,
  getKeyFromUrl,
  getObjectNameFromPresignedUrl,
  getObjectStream,
  getPublicObjectUrl,
  isOurBucketUrl,
  uploadFile,
  uploadToS3,
} from './storage_service.js';

export { s3, assertS3Configured, getS3BucketName, getS3Region } from '../../config/s3.js';

/** Pastas padrão no bucket — alinhar com os módulos de domínio. */
export const StorageFolders = {
  pontos: 'pontos',
  formularios: 'formularios',
  comprovantes: 'comprovantes',
  notasFiscais: 'notas-fiscais',
  empresa: 'empresa',
  /** Base: `membros/{membroId}/rosto` ou `.../corpo-inteiro` — ver módulo equipe. */
  membrosCadastro: 'membros',
} as const;

export type StorageFolder = (typeof StorageFolders)[keyof typeof StorageFolders];
