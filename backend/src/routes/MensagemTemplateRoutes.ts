import { Router } from 'express';
import { MensagemTemplateController } from '../controller/Whatsapp/MensagemTemplateController';
const templateController = new MensagemTemplateController();

const messagemTemplateRouter = Router();

messagemTemplateRouter.get('/templates', templateController.index);
messagemTemplateRouter.post('/templates', templateController.storeOrUpdate);
messagemTemplateRouter.get('/templates/variables', templateController.getVariables);

export default messagemTemplateRouter;