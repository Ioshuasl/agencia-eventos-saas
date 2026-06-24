import type { Request, Response, NextFunction } from 'express';

import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';

import {

  checklistIdParamSchema,

  checklistNestedIdParamSchema,

  createChecklistSchema,

  listChecklistsQuerySchema,

  updateChecklistSchema,

} from '../schemas/checklist_schema.js';

import {

  checklistItemIdParamSchema,

  createChecklistItemSchema,

  updateChecklistItemSchema,

} from '../schemas/checklist_item_schema.js';

import { checklistItemActionIdParamSchema } from '../schemas/concluir_checklist_item_schema.js';

import { checklistService } from '../services/checklist_service.js';



export class ChecklistController {

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const query = listChecklistsQuerySchema.parse(req.query);

      const result = await checklistService.list(query);

      res.status(200).json(result);

    } catch (error) {

      next(error);

    }

  };



  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = checklistIdParamSchema.parse(req.params);

      const checklist = await checklistService.findById(id);

      res.status(200).json(checklist);

    } catch (error) {

      next(error);

    }

  };



  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const body = createChecklistSchema.parse(req.body);

      const checklist = await checklistService.create(body);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.CREATE,

        entidade: ACTIVITY_ENTIDADE.CHECKLISTS,

        entidade_id: checklist.id,

        metadata: { evento_id: checklist.evento_id, nome: checklist.nome },

      });

      res.status(201).json(checklist);

    } catch (error) {

      next(error);

    }

  };



  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = checklistIdParamSchema.parse(req.params);

      const body = updateChecklistSchema.parse(req.body);

      const checklist = await checklistService.update(id, body);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.UPDATE,

        entidade: ACTIVITY_ENTIDADE.CHECKLISTS,

        entidade_id: checklist.id,

      });

      res.status(200).json(checklist);

    } catch (error) {

      next(error);

    }

  };



  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = checklistIdParamSchema.parse(req.params);

      await checklistService.delete(id);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.DELETE,

        entidade: ACTIVITY_ENTIDADE.CHECKLISTS,

        entidade_id: id,

      });

      res.status(204).send();

    } catch (error) {

      next(error);

    }

  };



  listItens = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { checklistId } = checklistNestedIdParamSchema.parse(req.params);

      const itens = await checklistService.listItens(checklistId);

      res.status(200).json(itens);

    } catch (error) {

      next(error);

    }

  };



  getItemById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { checklistId, itemId } = checklistItemIdParamSchema.parse(req.params);

      const item = await checklistService.findItemById(checklistId, itemId);

      res.status(200).json(item);

    } catch (error) {

      next(error);

    }

  };



  createItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { checklistId } = checklistNestedIdParamSchema.parse(req.params);

      const body = createChecklistItemSchema.parse(req.body);

      const item = await checklistService.createItem(checklistId, body);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.CREATE,

        entidade: ACTIVITY_ENTIDADE.CHECKLIST_ITEMS,

        entidade_id: item.id,

        metadata: { checklist_id: checklistId },

      });

      res.status(201).json(item);

    } catch (error) {

      next(error);

    }

  };



  updateItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { checklistId, itemId } = checklistItemIdParamSchema.parse(req.params);

      const body = updateChecklistItemSchema.parse(req.body);

      const item = await checklistService.updateItem(checklistId, itemId, body);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.UPDATE,

        entidade: ACTIVITY_ENTIDADE.CHECKLIST_ITEMS,

        entidade_id: item.id,

        metadata: { checklist_id: checklistId },

      });

      res.status(200).json(item);

    } catch (error) {

      next(error);

    }

  };



  removeItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { checklistId, itemId } = checklistItemIdParamSchema.parse(req.params);

      await checklistService.deleteItem(checklistId, itemId);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.DELETE,

        entidade: ACTIVITY_ENTIDADE.CHECKLIST_ITEMS,

        entidade_id: itemId,

        metadata: { checklist_id: checklistId },

      });

      res.status(204).send();

    } catch (error) {

      next(error);

    }

  };



  concluirItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = checklistItemActionIdParamSchema.parse(req.params);

      const item = await checklistService.concluirItem(id, req.user!.id);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.UPDATE,

        entidade: ACTIVITY_ENTIDADE.CHECKLIST_ITEMS,

        entidade_id: item.id,

        metadata: { checklist_id: item.checklist_id, concluido: true },

      });

      res.status(200).json(item);

    } catch (error) {

      next(error);

    }

  };



  reabrirItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const { id } = checklistItemActionIdParamSchema.parse(req.params);

      const item = await checklistService.reabrirItem(id);

      logUserActivity(req, {

        userId: req.user!.id,

        acao: ACTIVITY_ACAO.UPDATE,

        entidade: ACTIVITY_ENTIDADE.CHECKLIST_ITEMS,

        entidade_id: item.id,

        metadata: { checklist_id: item.checklist_id, concluido: false },

      });

      res.status(200).json(item);

    } catch (error) {

      next(error);

    }

  };

}



export const checklistController = new ChecklistController();


