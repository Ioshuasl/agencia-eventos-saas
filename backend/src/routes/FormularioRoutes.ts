import { Router } from 'express';
import FormularioController from '../controller/Formulario/FormularioController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';

// ATUALIZADO: Importa os schemas refatorados
import {
  createFormularioSchema,
  updateFormularioSchema,
  idParamSchema // <-- Adicionado
} from '../schemas/FormularioSchema';

const formularioRoutes = Router();

// POST /formularios
formularioRoutes.post(
  '/formularios',
  authenticateToken,
  can('formulario:criar'),
  validate(createFormularioSchema), // (usa o novo schema)
  async (req, res) => {
    const resultado = await FormularioController.createFormulario(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

// GET /formularios
formularioRoutes.get(
  '/formularios',
  authenticateToken,
  can('formulario:listar'), //
  async (req, res) => {
    const resultado = await FormularioController.findAllFormularios(); //
    if (resultado && 'error' in resultado) return res.status(500).json(resultado); //
    return res.status(200).json(resultado); //
  }
);

// GET /formularios/:id
formularioRoutes.get(
  '/formularios/:id',
  authenticateToken,
  can('formulario:visualizar'), //
  validate(idParamSchema), // <-- ADICIONADO: Validação do ID
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await FormularioController.findFormularioById(id); //
    if (resultado && 'error' in resultado) return res.status(500).json(resultado); //
    if (!resultado) return res.status(404).json({ message: 'Formulário não encontrado' }); //
    return res.status(200).json(resultado); //
  }
);

formularioRoutes.get(
  '/formularios/evento/:eventoId',
  authenticateToken,
  // Não usamos can(...) aqui pois é uma rota utilitária para quem está trabalhando no evento
  // Poderíamos criar um middleware específico 'canParticipateInEvento', mas por ora o AuthToken basta
  async (req, res) => {
    const eventoId = parseInt(req.params.eventoId, 10);
    const resultado = await FormularioController.findFormulariosByEventoId(eventoId);

    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

// PUT /formularios/:id
formularioRoutes.put(
  '/formularios/:id',
  authenticateToken,
  can('formulario:editar'), //
  validate(updateFormularioSchema), // (usa o novo schema)
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await FormularioController.updateFormulario(id, req.body); //
    if (resultado && 'error' in resultado) return res.status(404).json(resultado); //
    return res.status(200).json(resultado); //
  }
);

// DELETE /formularios/:id
formularioRoutes.delete(
  '/formularios/:id',
  authenticateToken,
  can('formulario:deletar'), //
  validate(idParamSchema), // <-- ADICIONADO: Validação do ID
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await FormularioController.deleteFormulario(id); //
    if (resultado && 'error' in resultado) return res.status(404).json(resultado); //
    return res.status(200).json(resultado); //
  }
);

export default formularioRoutes;