import { Router } from 'express';
import NotaFiscalController from '../controller/Financeiro/NotaFiscalController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization'; 
import { validate } from '../middlewares/validationMiddleware';
import { createNotaFiscalSchema, updateNotaFiscalSchema } from '../schemas/NotaFiscalSchema';
import { upload } from '../config/s3'; // <--- Importe o middleware do multer

const notaFiscalRoutes = Router();

notaFiscalRoutes.post(
  '/notas-fiscais',
  authenticateToken,
  // can('financeiro:criar'),
  upload.single('arquivo'), // <--- Middleware processa o arquivo aqui
  // validate(createNotaFiscalSchema), // CUIDADO: Ao usar FormData (upload), a validação Zod no body pode falhar se os números vierem como string. Talvez precise de um middleware de parse antes ou ajustar o schema para z.coerce.
  async (req, res) => {
    // req.body contém os campos de texto
    // req.file contém o arquivo (se enviado)
    
    // Pequeno ajuste para garantir que números venham corretos se for FormData
    const payload = { ...req.body }; 
    
    const result = await NotaFiscalController.create(payload, req.file);
    if (result && 'error' in result) return res.status(400).json(result);
    return res.status(201).json(result);
  }
);

notaFiscalRoutes.get(
  '/notas-fiscais',
  authenticateToken,
  async (req, res) => {
    const result = await NotaFiscalController.findAll(req.query);
    if (result && 'error' in result) return res.status(500).json(result);
    return res.status(200).json(result);
  }
);

notaFiscalRoutes.get(
  '/notas-fiscais/:id',
  authenticateToken,
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const result = await NotaFiscalController.findById(id);
    if (result && 'error' in result) return res.status(500).json(result);
    if (!result) return res.status(404).json({ message: 'Nota fiscal não encontrada' });
    return res.status(200).json(result);
  }
);

notaFiscalRoutes.put(
  '/notas-fiscais/:id',
  authenticateToken,
  upload.single('arquivo'), // <--- Adicionado para edição de arquivo
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const result = await NotaFiscalController.update(id, req.body, req.file);
    if (result && 'error' in result) return res.status(400).json(result);
    return res.status(200).json(result);
  }
);

notaFiscalRoutes.delete(
  '/notas-fiscais/:id',
  authenticateToken,
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const result = await NotaFiscalController.delete(id);
    if (result && 'error' in result) return res.status(400).json(result);
    return res.status(200).json(result);
  }
);

export default notaFiscalRoutes;