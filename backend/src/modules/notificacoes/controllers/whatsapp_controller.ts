import type { Request, Response, NextFunction } from 'express';

import { enviarWhatsappSchema } from '../schemas/enviar_whatsapp_schema.js';
import { whatsappService } from '../services/whatsapp_service.js';

export class WhatsappController {
  enviar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = enviarWhatsappSchema.parse(req.body);
      const result = await whatsappService.sendText(body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const whatsappController = new WhatsappController();
