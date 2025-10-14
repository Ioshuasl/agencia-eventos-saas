import { Router } from 'express';
import RegistroPontoController from '../controller/RegistroPontoController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createRegistroPontoSchema } from '../schemas/RegistroPontoSchema';

const registroPontoRoutes = Router();

// Rota para criar um novo registro de ponto
registroPontoRoutes.post(
  '/registros-ponto',
  authenticateToken,
  can('ponto:registrar'), // Suposição de permissão
  validate(createRegistroPontoSchema),
  async (req, res) => {
    const resultado = await RegistroPontoController.createRegistro(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

// Rota para buscar os registros de uma promotora em um evento
registroPontoRoutes.get(
  '/eventos/:eventoId/promotoras/:promotoraId/registros-ponto',
  authenticateToken,
  can('ponto:visualizar'), // Suposição de permissão
  async (req, res) => {
    const eventoId = parseInt(req.params.eventoId, 10);
    const promotoraId = parseInt(req.params.promotoraId, 10);

    const resultado = await RegistroPontoController.findRegistrosByEventoAndPromotora(eventoId, promotoraId);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default registroPontoRoutes;