import { Router } from 'express';

import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';

import { authorize } from '../../../shared/middlewares/authorize_middleware.js';

import { upload } from '../../../shared/middlewares/upload_middleware.js';

import { notaFiscalController } from '../controllers/nota_fiscal_controller.js';



const notaFiscalRoutes = Router();



notaFiscalRoutes.use(authenticate);



notaFiscalRoutes.get('/', authorize('financeiro:read'), notaFiscalController.list);

notaFiscalRoutes.post('/', authorize('financeiro:write'), notaFiscalController.create);

notaFiscalRoutes.post(

  '/:id/arquivo',

  authorize('financeiro:write'),

  upload.single('arquivo'),

  notaFiscalController.uploadArquivo,

);

notaFiscalRoutes.get('/:id', authorize('financeiro:read'), notaFiscalController.getById);

notaFiscalRoutes.put('/:id', authorize('financeiro:write'), notaFiscalController.update);

notaFiscalRoutes.delete('/:id', authorize('financeiro:write'), notaFiscalController.remove);



export { notaFiscalRoutes };

