import type { Request, Response, NextFunction } from 'express';
import {
  createEnderecoSchema,
  enderecoIdParamSchema,
  updateEnderecoSchema,
} from '../schemas/endereco_schema.js';
import { enderecoService } from '../services/endereco_service.js';

export class EnderecoController {
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createEnderecoSchema.parse(req.body);
      const endereco = await enderecoService.create(body);
      res.status(201).json(endereco);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = enderecoIdParamSchema.parse(req.params);
      const endereco = await enderecoService.findById(id);
      res.status(200).json(endereco);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = enderecoIdParamSchema.parse(req.params);
      const body = updateEnderecoSchema.parse(req.body);
      const endereco = await enderecoService.update(id, body);
      res.status(200).json(endereco);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = enderecoIdParamSchema.parse(req.params);
      await enderecoService.delete(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const enderecoController = new EnderecoController();
