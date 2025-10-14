import { Router } from 'express';
import FormularioController from '../controller/FormularioController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createFormularioSchema, updateFormularioSchema } from '../schemas/FormularioSchema';

const formularioRoutes = Router();

formularioRoutes.post(
  '/formularios',
  authenticateToken,
  can('formulario:criar'), // Suposição de permissão
  validate(createFormularioSchema),
  async (req, res) => {
    const resultado = await FormularioController.createFormulario(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

formularioRoutes.get(
  '/formularios',
  authenticateToken,
  can('formulario:listar'), // Suposição de permissão
  async (req, res) => {
    const resultado = await FormularioController.findAllFormularios();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

formularioRoutes.get(
  '/formularios/:id',
  authenticateToken,
  can('formulario:visualizar'), // Suposição de permissão
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await FormularioController.findFormularioById(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Formulário não encontrado' });
    return res.status(200).json(resultado);
  }
);

formularioRoutes.put(
  '/formularios/:id',
  authenticateToken,
  can('formulario:editar'), // Suposição de permissão
  validate(updateFormularioSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await FormularioController.updateFormulario(id, req.body);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

formularioRoutes.delete(
  '/formularios/:id',
  authenticateToken,
  can('formulario:deletar'), // Suposição de permissão
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await FormularioController.deleteFormulario(id);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default formularioRoutes;