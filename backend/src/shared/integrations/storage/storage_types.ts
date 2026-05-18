/** Arquivo recebido via multer.memoryStorage(). */
export interface MulterMemoryFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
}

export interface StorageUploadResult {
  key: string;
  url: string;
  /** Alias de `key` para compatibilidade com fluxos que usam objectName. */
  objectName: string;
}

export interface ObjectStreamResult {
  stream: NodeJS.ReadableStream;
  contentType: string;
  size: number;
}
