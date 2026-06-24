import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { membroPagamentoController } from '../controllers/membro_pagamento_controller.js';

const membroPagamentoRoutes = Router();

membroPagamentoRoutes.use(authenticate);

membroPagamentoRoutes.get('/saldo', authorize('equipe:read'), membroPagamentoController.getSaldo);
membroPagamentoRoutes.get('/', authorize('equipe:read'), membroPagamentoController.list);
membroPagamentoRoutes.get('/:id', authorize('equipe:read'), membroPagamentoController.getById);

export { membroPagamentoRoutes };
