import { Router } from 'express';
import FechamentoController from '../controller/FechamentoController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { fechamentoSchema } from '../schemas/FechamentoSchema';

const fechamentoRoutes = Router();

fechamentoRoutes.post(
  '/eventos/:id/fechamento-promotoras',
  authenticateToken,
  can('fechamento:executar'),
  validate(fechamentoSchema),
  async (req, res) => {
    const eventoId = parseInt(req.params.id, 10);
    const { data_vencimento } = req.body;
    
    const resultado = await FechamentoController.fecharPagamentosPromotoras(eventoId, data_vencimento);

    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default fechamentoRoutes;