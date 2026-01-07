import { Router } from 'express';
import WebhookController from '../controller/Whatsapp/WebhookController';

const routes = Router();

// Endpoint que será configurado na Evolution API: 
// Ex: https://seu-dominio.com/webhooks/evolution
routes.post('/evolution', WebhookController.handle);

export default routes;