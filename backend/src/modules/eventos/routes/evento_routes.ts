import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { eventoController } from '../controllers/evento_controller.js';
import { eventoVisaoController } from '../controllers/evento_visao_controller.js';
import { finalizarEventoController } from '../controllers/finalizar_evento_controller.js';
import { eventoCronogramaRoutes } from './evento_cronograma_routes.js';
import { eventoBudgetRoutes } from './evento_budget_routes.js';
import { eventoFornecedorRoutes } from './evento_fornecedor_routes.js';
import { eventoMembroRoutes } from './evento_membro_routes.js';
import { eventoNotaFiscalRoutes } from './evento_nota_fiscal_routes.js';

const eventoRoutes = Router();

eventoRoutes.use(authenticate);

eventoRoutes.get('/', authorize('eventos:read'), eventoController.list);
eventoRoutes.post('/', authorize('eventos:write'), eventoController.create);
eventoRoutes.use('/:eventoId/cronograma', eventoCronogramaRoutes);
eventoRoutes.use('/:eventoId/budget', eventoBudgetRoutes);
eventoRoutes.use('/:eventoId/membros', eventoMembroRoutes);
eventoRoutes.use('/:eventoId/fornecedores', eventoFornecedorRoutes);
eventoRoutes.use('/:eventoId/notas-fiscais', eventoNotaFiscalRoutes);
eventoRoutes.get('/:id/visao-operacional', authorize('eventos:read'), eventoVisaoController.getVisaoOperacional);
eventoRoutes.get('/:id', authorize('eventos:read'), eventoController.getById);
eventoRoutes.patch('/:id/cancelar', authorize('eventos:write'), eventoController.cancelar);
eventoRoutes.post('/:id/finalizar', authorize('eventos:write'), finalizarEventoController.finalizar);
eventoRoutes.put('/:id', authorize('eventos:write'), eventoController.update);
eventoRoutes.delete('/:id', authorize('eventos:write'), eventoController.remove);

export { eventoRoutes };
