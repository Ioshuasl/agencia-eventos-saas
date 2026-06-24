import type { NextFunction, Request, Response } from 'express';
import { upload } from '../../../shared/middlewares/upload_middleware.js';

const cadastroMembroUpload = upload.fields([
  { name: 'rosto', maxCount: 10 },
  { name: 'corpo_inteiro', maxCount: 10 },
]);

/** Aplica multer apenas em multipart — JSON segue sem alteração. */
export function optionalCadastroMembroUpload(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.is('multipart/form-data')) {
    cadastroMembroUpload(req, res, next);
    return;
  }
  next();
}
