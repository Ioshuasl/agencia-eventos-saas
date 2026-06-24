import sequelize from '../../../shared/config/database.js';

import { AppError } from '../../../shared/utils/app_error.js';

import {

  buildPaginatedResult,

  parsePagination,

  type PaginatedResult,

} from '../../../shared/utils/pagination.js';

import { eventosPublic } from '../../eventos/eventos_public.js';

import type {

  ChecklistAttributes,

  ChecklistPorEventoItem,

  ChecklistPublic,

  CreateChecklistInput,

  ListChecklistsFilters,

  UpdateChecklistInput,

} from '../interfaces/checklist_interface.js';

import type {

  ChecklistItemAttributes,

  CreateChecklistItemInput,

  UpdateChecklistItemInput,

} from '../interfaces/checklist_item_interface.js';

import { checklistRepository } from '../repositories/checklist_repository.js';

import type { ListChecklistsQuerySchema } from '../schemas/checklist_schema.js';



export class ChecklistService {

  async create(data: CreateChecklistInput): Promise<ChecklistPublic> {

    await eventosPublic.findById(data.evento_id);



    return sequelize.transaction((transaction) =>

      checklistRepository.create(data, transaction),

    );

  }



  async findById(id: number): Promise<ChecklistPublic> {

    const checklist = await checklistRepository.findById(id);

    if (!checklist) {

      throw new AppError(404, 'Checklist não encontrado');

    }

    return checklist;

  }



  async list(query: ListChecklistsQuerySchema): Promise<PaginatedResult<ChecklistAttributes>> {

    const pagination = parsePagination(query);

    const filters: ListChecklistsFilters = {

      evento_id: query.evento_id,

    };



    const { rows, count } = await checklistRepository.findAndCountAll(

      filters,

      pagination.offset,

      pagination.limit,

    );



    return buildPaginatedResult(rows, count, pagination);

  }



  async listByEventoIdWithResumo(eventoId: number): Promise<ChecklistPorEventoItem[]> {

    await eventosPublic.findById(eventoId);

    const checklists = await checklistRepository.findAllByEventoIdWithItens(eventoId);

    return checklists.map((checklist) => {

      const concluidos = checklist.itens.filter((item) => item.concluido).length;

      const totalItens = checklist.itens.length;

      return {

        id: checklist.id,

        evento_id: checklist.evento_id,

        nome: checklist.nome,

        resumo: {

          total_itens: totalItens,

          concluidos,

          pendentes: totalItens - concluidos,

        },

        itens: checklist.itens,

      };

    });

  }



  async update(id: number, data: UpdateChecklistInput): Promise<ChecklistPublic> {

    const updated = await checklistRepository.update(id, data);

    if (!updated) {

      throw new AppError(404, 'Checklist não encontrado');

    }

    return updated;

  }



  async delete(id: number): Promise<void> {

    const checklist = await checklistRepository.findById(id);

    if (!checklist) {

      throw new AppError(404, 'Checklist não encontrado');

    }



    await checklistRepository.delete(id);

  }



  async listItens(checklistId: number): Promise<ChecklistItemAttributes[]> {

    await this.findById(checklistId);

    return checklistRepository.findItensByChecklistId(checklistId);

  }



  async findItemById(checklistId: number, itemId: number): Promise<ChecklistItemAttributes> {

    await this.findById(checklistId);

    const item = await checklistRepository.findItemById(checklistId, itemId);

    if (!item) {

      throw new AppError(404, 'Item de checklist não encontrado');

    }

    return item;

  }



  async createItem(

    checklistId: number,

    data: CreateChecklistItemInput,

  ): Promise<ChecklistItemAttributes> {

    await this.findById(checklistId);

    return checklistRepository.createItem(checklistId, data);

  }



  async updateItem(

    checklistId: number,

    itemId: number,

    data: UpdateChecklistItemInput,

  ): Promise<ChecklistItemAttributes> {

    await this.findById(checklistId);

    const updated = await checklistRepository.updateItem(checklistId, itemId, data);

    if (!updated) {

      throw new AppError(404, 'Item de checklist não encontrado');

    }

    return updated;

  }



  async deleteItem(checklistId: number, itemId: number): Promise<void> {

    await this.findById(checklistId);

    const deleted = await checklistRepository.deleteItem(checklistId, itemId);

    if (!deleted) {

      throw new AppError(404, 'Item de checklist não encontrado');

    }

  }



  async concluirItem(itemId: number, userId: number): Promise<ChecklistItemAttributes> {

    const item = await checklistRepository.findItemByIdOnly(itemId);

    if (!item) {

      throw new AppError(404, 'Item de checklist não encontrado');

    }

    if (item.concluido) {

      throw new AppError(409, 'Item já está concluído');

    }



    const updated = await checklistRepository.concluirItem(itemId, userId, new Date());

    if (!updated) {

      throw new AppError(404, 'Item de checklist não encontrado');

    }

    return updated;

  }



  async reabrirItem(itemId: number): Promise<ChecklistItemAttributes> {

    const item = await checklistRepository.findItemByIdOnly(itemId);

    if (!item) {

      throw new AppError(404, 'Item de checklist não encontrado');

    }

    if (!item.concluido) {

      throw new AppError(409, 'Item já está aberto');

    }



    const updated = await checklistRepository.reabrirItem(itemId);

    if (!updated) {

      throw new AppError(404, 'Item de checklist não encontrado');

    }

    return updated;

  }

}



export const checklistService = new ChecklistService();


