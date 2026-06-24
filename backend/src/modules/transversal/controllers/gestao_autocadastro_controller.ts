import type { Request, Response, NextFunction } from 'express';
import {
  gestaoAutocadastroParamsSchema,
  listAutocadastrosQuerySchema,
} from '../schemas/autocadastro_schema.js';
import { gestaoAutocadastroService } from '../services/gestao_autocadastro_service.js';

export class GestaoAutocadastroController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listAutocadastrosQuerySchema.parse(req.query);
      const result = await gestaoAutocadastroService.listPending(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  aprovar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { perfil, id } = gestaoAutocadastroParamsSchema.parse(req.params);
      const result = await gestaoAutocadastroService.aprovar(perfil, id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  rejeitar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { perfil, id } = gestaoAutocadastroParamsSchema.parse(req.params);
      const result = await gestaoAutocadastroService.rejeitar(perfil, id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const gestaoAutocadastroController = new GestaoAutocadastroController();
