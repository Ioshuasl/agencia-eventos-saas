import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { receitaController } from '../controllers/receita_controller.js';

const receitaParcelaRoutes = Router({ mergeParams: true });

receitaParcelaRoutes.use(authenticate);

receitaParcelaRoutes.get('/', authorize('financeiro:read'), receitaController.listParcelas);
receitaParcelaRoutes.post('/', authorize('financeiro:write'), receitaController.createParcela);
receitaParcelaRoutes.get('/:id', authorize('financeiro:read'), receitaController.getParcelaById);
receitaParcelaRoutes.put('/:id', authorize('financeiro:write'), receitaController.updateParcela);
receitaParcelaRoutes.patch(
  '/:id/pagar',
  authorize('financeiro:write'),
  receitaController.marcarParcelaPaga,
);
receitaParcelaRoutes.delete('/:id', authorize('financeiro:write'), receitaController.removeParcela);

const receitaRoutes = Router();

receitaRoutes.use(authenticate);

receitaRoutes.get('/', authorize('financeiro:read'), receitaController.list);
receitaRoutes.post('/', authorize('financeiro:write'), receitaController.create);
receitaRoutes.use('/:receitaId/parcelas', receitaParcelaRoutes);
receitaRoutes.patch('/:id/cancelar', authorize('financeiro:write'), receitaController.cancelar);
receitaRoutes.get('/:id', authorize('financeiro:read'), receitaController.getById);
receitaRoutes.put('/:id', authorize('financeiro:write'), receitaController.update);

export { receitaRoutes };
