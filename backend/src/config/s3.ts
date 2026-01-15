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
  const MimeTypesPermitidos = [
    'image/jpeg', 
    'image/png', 
    'image/gif', 
    'image/webp',
    'application/pdf',       // Suporte a PDF
    'application/xml',       // Suporte a XML
    'text/xml'               // Suporte a XML (texto)
  ];

  if (MimeTypesPermitidos.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Tipo de arquivo inválido. Apenas imagens, PDF e XML são permitidos.'));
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

/**
 * Função auxiliar para enviar o arquivo da memória para o S3
 */
export const uploadToS3 = async (file: Express.Multer.File, folder: string): Promise<string> => {
  const fileExtension = file.originalname.split('.').pop();
  
  // GERAÇÃO DE NOME SEM UUID: Timestamp + Número Aleatório
  const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
  const fileName = `${folder}/${uniqueName}.${fileExtension}`;

  const params = {
    Bucket: process.env.AWS_BUCKET_NAME!, 
    Key: fileName,
    Body: file.buffer,
    ContentType: file.mimetype,
    // ACL: 'public-read' // Descomente se o bucket permitir ACLs públicas
  };

  const data = await s3.upload(params).promise();
  return data.Location; // Retorna a URL do arquivo
};

/**
 * Função para deletar arquivo do S3
 */
export const deleteFromS3 = async (fileUrl: string): Promise<void> => {
  try {
    const urlParts = fileUrl.split('.com/');
    if (urlParts.length < 2) return;
    const key = urlParts[1];

    await s3.deleteObject({
      Bucket: process.env.AWS_BUCKET_NAME!,
      Key: key
    }).promise();
  } catch (error) {
    console.error("Erro ao deletar arquivo do S3:", error);
  }
};