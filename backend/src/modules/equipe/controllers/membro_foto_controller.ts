import type { Request, Response, NextFunction } from 'express';
import type { MulterMemoryFile } from '../../../shared/integrations/storage/index.js';
import {
  createMembroFotoSchema,
  listMembroFotosQuerySchema,
  membroFotoIdParamsSchema,
  membroFotoParamsSchema,
} from '../schemas/membro_foto_schema.js';
import { membroFotoService } from '../services/membro_foto_service.js';

export class MembroFotoController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { membroId } = membroFotoParamsSchema.parse(req.params);
      const query = listMembroFotosQuerySchema.parse(req.query);
      const fotos = await membroFotoService.list(membroId, query);
      res.status(200).json(fotos);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { membroId } = membroFotoParamsSchema.parse(req.params);
      const body = createMembroFotoSchema.parse(req.body);
      const file = req.file as MulterMemoryFile | undefined;
      const foto = await membroFotoService.addOrReplace(membroId, body, file);
      res.status(201).json(foto);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { membroId, fotoId } = membroFotoIdParamsSchema.parse(req.params);
      await membroFotoService.remove(membroId, fotoId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const membroFotoController = new MembroFotoController();
