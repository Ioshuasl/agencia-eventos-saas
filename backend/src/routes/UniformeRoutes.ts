import { Router } from 'express';
import UniformeController from '../controller/Evento/UniformeController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { upload } from '../config/s3'; // Importa o multer configurado
import { createUniformeSchema, updateUniformeSchema } from '../schemas/UniformeSchema';

const uniformeRoutes = Router();

// Criar Uniforme (Dados textuais)
uniformeRoutes.post(
  '/uniformes',
  authenticateToken,
  //can('evento:editar'), // Ou uma permissão específica para uniformes
  validate(createUniformeSchema),
  async (req, res) => {
    const resultado = await UniformeController.createUniforme(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

// Listar todos os Uniformes
uniformeRoutes.get(
  '/uniformes',
  authenticateToken,
  async (req, res) => {
    // Passa os query params (page, limit, search) para o controller
    const resultado = await UniformeController.findAllUniformes(req.query);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Buscar Uniforme por ID
uniformeRoutes.get(
  '/uniformes/:id',
  authenticateToken,
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await UniformeController.findUniformeById(id);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Atualizar Uniforme (Dados textuais)
uniformeRoutes.put(
  '/uniformes/:id',
  authenticateToken,
  //can('evento:editar'),
  validate(updateUniformeSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await UniformeController.updateUniforme(id, req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Upload/Atualização da Foto do Uniforme
uniformeRoutes.put(
  '/uniformes/:id/foto',
  authenticateToken,
  //can('evento:editar'),
  upload.single('foto'), // Middleware do s3.ts
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!req.file) return res.status(400).json({ error: true, message: 'Nenhuma foto enviada.' });
    
    const resultado = await UniformeController.uploadFotoUniforme(id, req.file);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Deletar Uniforme
uniformeRoutes.delete(
  '/uniformes/:id',
  authenticateToken,
  //can('evento:editar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await UniformeController.deleteUniforme(id);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default uniformeRoutes;