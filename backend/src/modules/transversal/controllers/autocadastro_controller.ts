import type { Request, Response, NextFunction } from 'express';
import {
  aceitarConviteSchema,
} from '../schemas/autocadastro_schema.js';
import { conviteContaService } from '../services/convite_conta_service.js';

export class AutocadastroController {
  aceitarConvite = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = aceitarConviteSchema.parse(req.body);
      const result = await conviteContaService.aceitar(body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const autocadastroController = new AutocadastroController();
