import type { Request, Response, NextFunction } from 'express';

import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';

import {

  createPlanoContasCategoriaSchema,

  listPlanoContasCategoriasQuerySchema,

  planoContasCategoriaIdParamSchema,

  updatePlanoContasCategoriaSchema,

} from '../schemas/plano_contas_schema.js';

import { planoContasService } from '../services/plano_contas_service.js';



export class PlanoContasController {

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const query = listPlanoContasCategoriasQuerySchema.parse(req.query);



      if (query.formato === 'hierarquia') {

        const result = await planoContasService.listHierarchy(query);

        res.status(200).json(result);

        return;

      }



      const result = await planoContasService.listFlat(query);

      res.status(200).json(result);

    } catch (error) {

      next(error);

    }

  };



  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = planoContasCategoriaIdParamSchema.parse(req.params);

      const categoria = await planoContasService.findById(id);

      res.status(200).json(categoria);

    } catch (error) {

      next(error);

    }

  };



  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const body = createPlanoContasCategoriaSchema.parse(req.body);

      const categoria = await planoContasService.create(body);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.CREATE,

        entidade: ACTIVITY_ENTIDADE.PLANO_CONTAS_CATEGORIAS,

        entidade_id: categoria.id,

        metadata: {

          nome: categoria.nome,

          tipo: categoria.tipo,

        },

      });

      res.status(201).json(categoria);

    } catch (error) {

      next(error);

    }

  };



  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = planoContasCategoriaIdParamSchema.parse(req.params);

      const body = updatePlanoContasCategoriaSchema.parse(req.body);

      const categoria = await planoContasService.update(id, body);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.UPDATE,

        entidade: ACTIVITY_ENTIDADE.PLANO_CONTAS_CATEGORIAS,

        entidade_id: categoria.id,

      });

      res.status(200).json(categoria);

    } catch (error) {

      next(error);

    }

  };



  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = planoContasCategoriaIdParamSchema.parse(req.params);

      await planoContasService.delete(id);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.DELETE,

        entidade: ACTIVITY_ENTIDADE.PLANO_CONTAS_CATEGORIAS,

        entidade_id: id,

      });

      res.status(204).send();

    } catch (error) {

      next(error);

    }

  };

}



export const planoContasController = new PlanoContasController();

