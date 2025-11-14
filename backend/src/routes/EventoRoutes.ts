import { Router } from 'express';
import EventoController from '../controller/Evento/EventoController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createEventoSchema, updateEventoSchema } from '../schemas/EventoSchema';

const eventoRoutes = Router();

eventoRoutes.post(
  '/eventos',
  authenticateToken,
  can('evento:criar'),
  validate(createEventoSchema),
  async (req, res) => {
    const resultado = await EventoController.createEvento(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

eventoRoutes.get(
  '/eventos',
  authenticateToken,
  can('evento:listar'),
  async (req, res) => {
    const resultado = await EventoController.findAllEventos(req.query);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

eventoRoutes.get(
  '/orcamentos',
  authenticateToken,
  can('evento:listar'),
  async (req, res) => {
    const resultado = await EventoController.findAllOrcamentos(); 
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Rota para listar eventos (leve, para selects)
eventoRoutes.get(
  '/eventos/list',
  authenticateToken,
  async (req, res) => {
    const resultado = await EventoController.findAllEventosList();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

eventoRoutes.get(
  '/eventos/:id',
  authenticateToken,
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const page = parseInt(req.query.page as string, 10) || 1; 
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10;
    const resultado = await EventoController.findEventoById(id, page, pageSize); 

    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado || !resultado.evento) return res.status(404).json({ message: 'Evento não encontrado' }); 
    
    return res.status(200).json(resultado);
  }
);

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


export default eventoRoutes;