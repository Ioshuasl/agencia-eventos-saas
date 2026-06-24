import type { Request, Response, NextFunction } from 'express';

import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';

import {

  createNotaFiscalSchema,

  listNotasFiscaisQuerySchema,

  notaFiscalIdParamSchema,

  updateNotaFiscalSchema,

} from '../schemas/nota_fiscal_schema.js';

import { notaFiscalService } from '../services/nota_fiscal_service.js';



export class NotaFiscalController {

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const query = listNotasFiscaisQuerySchema.parse(req.query);

      const result = await notaFiscalService.list(query);

      res.status(200).json(result);

    } catch (error) {

      next(error);

    }

  };



  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = notaFiscalIdParamSchema.parse(req.params);

      const nota = await notaFiscalService.findById(id);

      res.status(200).json(nota);

    } catch (error) {

      next(error);

    }

  };



  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const body = createNotaFiscalSchema.parse(req.body);

      const nota = await notaFiscalService.create(body);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.CREATE,

        entidade: ACTIVITY_ENTIDADE.NOTAS_FISCAIS,

        entidade_id: nota.id,

        metadata: {

          numero: nota.numero,

          tipo: nota.tipo,

          evento_id: nota.evento_id,

        },

      });

      res.status(201).json(nota);

    } catch (error) {

      next(error);

    }

  };



  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = notaFiscalIdParamSchema.parse(req.params);

      const body = updateNotaFiscalSchema.parse(req.body);

      const nota = await notaFiscalService.update(id, body);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.UPDATE,

        entidade: ACTIVITY_ENTIDADE.NOTAS_FISCAIS,

        entidade_id: nota.id,

      });

      res.status(200).json(nota);

    } catch (error) {

      next(error);

    }

  };



  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = notaFiscalIdParamSchema.parse(req.params);

      await notaFiscalService.delete(id);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.DELETE,

        entidade: ACTIVITY_ENTIDADE.NOTAS_FISCAIS,

        entidade_id: id,

      });

      res.status(204).send();

    } catch (error) {

      next(error);

    }

  };



  uploadArquivo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = notaFiscalIdParamSchema.parse(req.params);

      const nota = await notaFiscalService.uploadArquivo(id, req.file);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.UPDATE,

        entidade: ACTIVITY_ENTIDADE.NOTAS_FISCAIS,

        entidade_id: nota.id,

        metadata: { acao: 'upload_arquivo' },

      });

      res.status(200).json(nota);

    } catch (error) {

      next(error);

    }

  };

}



export const notaFiscalController = new NotaFiscalController();

