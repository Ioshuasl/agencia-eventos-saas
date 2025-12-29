import aws from 'aws-sdk';
import multer, { FileFilterCallback } from 'multer';
import { Request } from 'express';
import dotenv from 'dotenv';

dotenv.config();

aws.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

export const s3 = new aws.S3();

// Função para filtrar os tipos de arquivo permitidos
const fileFilter = (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  const MimeTypesPermitidos = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

  if (MimeTypesPermitidos.includes(file.mimetype)) {
    cb(null, true); // Aceita o arquivo
  } else {
    cb(new Error('Tipo de arquivo inválido. Apenas imagens (jpeg, png, gif, webp) são permitidas.')); // Rejeita o arquivo
  }
};

const storage = multer.memoryStorage();

export const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 1024 * 1024 * 10 // 10MB
  },
  fileFilter: fileFilter,
});