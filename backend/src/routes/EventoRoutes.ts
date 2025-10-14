import { Router } from 'express';
import EventoController from '../controller/EventoController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createEventoSchema, updateEventoSchema } from '../schemas/EventoSchema';

const eventoRoutes = Router();

// Endpoint para CRIAR um novo "orçamento" (um evento com status 'orçamento')
eventoRoutes.post(
  '/eventos',
  authenticateToken,
  can('evento:criar'), // Permissão genérica para criar
  validate(createEventoSchema),
  async (req, res) => {
    const resultado = await EventoController.createEvento(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

// Endpoint para LISTAR eventos e/ou orçamentos
// Ex: GET /api/eventos -> Lista todos
// Ex: GET /api/eventos?status=orçamento -> Lista apenas orçamentos
eventoRoutes.get(
  '/eventos',
  authenticateToken,
  can('evento:listar'),
  async (req, res) => {
    const resultado = await EventoController.findAllEventos(req.query); // Passa os filtros
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Endpoint para VISUALIZAR um evento/orçamento específico
eventoRoutes.get(
  '/eventos/:id',
  authenticateToken,
  can('evento:visualizar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await EventoController.findEventoById(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Evento não encontrado' });
    return res.status(200).json(resultado);
  }
);

// Endpoint para ATUALIZAR um evento/orçamento
// É aqui que um orçamento é "convertido" em evento, enviando { "status": "aprovado" }
eventoRoutes.put(
  '/eventos/:id',
  authenticateToken,
  can('evento:editar'),
  validate(updateEventoSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await EventoController.updateEvento(id, req.body);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

eventoRoutes.delete(
  '/eventos/:id',
  authenticateToken,
  can('evento:deletar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await EventoController.deleteEvento(id);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Rotas para gerenciar associações
eventoRoutes.post(
  '/eventos/:id/promotoras',
  authenticateToken,
  can('evento:gerenciar_promotoras'),
  async (req, res) => {
    const evento_id = parseInt(req.params.id, 10);
    const resultado = await EventoController.addPromotoraToEvento(evento_id, req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

eventoRoutes.delete(
  '/eventos/:id/promotoras/:promotoraId',
  authenticateToken,
  can('evento:gerenciar_promotoras'),
  async (req, res) => {
    const evento_id = parseInt(req.params.id, 10);
    const promotora_id = parseInt(req.params.promotoraId, 10);
    const resultado = await EventoController.removePromotoraFromEvento(evento_id, promotora_id);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);


export default eventoRoutes;