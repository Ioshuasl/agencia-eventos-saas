import { Router } from 'express';
import AvaliacaoController from '../controller/AvaliacaoController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createAvaliacaoSchema } from '../schemas/AvaliacaoSchema';

const avaliacaoRoutes = Router();

avaliacaoRoutes.post(
  '/avaliacoes',
  authenticateToken,
  can('avaliacao:criar'), // Supondo que exista uma permissão para criar avaliações
  validate(createAvaliacaoSchema),
  async (req, res) => {
    const resultado = await AvaliacaoController.createAvaliacao(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

export default avaliacaoRoutes;