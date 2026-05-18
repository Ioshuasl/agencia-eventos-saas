import multer from 'multer';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

/** Multer em memória — adequado para upload via `shared/integrations/storage`. */
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});
