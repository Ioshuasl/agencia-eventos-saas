import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type {
  CentroCustoAttributes,
  CreateCentroCustoInput,
  CreateEventoBudgetItemInput,
  EventoBudgetItemPublic,
  EventoBudgetResumo,
  UpdateCentroCustoInput,
  UpdateEventoBudgetItemInput,
} from '../interfaces/evento_budget_interface.js';
import { eventoBudgetRepository } from '../repositories/evento_budget_repository.js';
import type { ListCentrosCustoQuerySchema } from '../schemas/evento_budget_schema.js';
import { eventoService } from './evento_service.js';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export class EventoBudgetService {
  async listCentros(
    query: ListCentrosCustoQuerySchema,
  ): Promise<PaginatedResult<CentroCustoAttributes>> {
    const pagination = parsePagination(query);
    const { rows, count } = await eventoBudgetRepository.listCentros(
      { search: query.q, ativo: query.ativo },
      pagination.offset,
      pagination.limit,
    );
    return buildPaginatedResult(rows, count, pagination);
  }

  async findCentroById(id: number): Promise<CentroCustoAttributes> {
    const centro = await eventoBudgetRepository.findCentroById(id);
    if (!centro) {
      throw new AppError(404, 'Centro de custo não encontrado');
    }
    return centro;
  }

  async createCentro(data: CreateCentroCustoInput): Promise<CentroCustoAttributes> {
    await this.assertCentroNomeAvailable(data.nome);
    return eventoBudgetRepository.createCentro(data);
  }

  async updateCentro(id: number, data: UpdateCentroCustoInput): Promise<CentroCustoAttributes> {
    if (data.nome !== undefined) {
      await this.assertCentroNomeAvailable(data.nome, id);
    }

    const updated = await eventoBudgetRepository.updateCentro(id, data);
    if (!updated) {
      throw new AppError(404, 'Centro de custo não encontrado');
    }
    return updated;
  }

  async deleteCentro(id: number): Promise<void> {
    await this.findCentroById(id);

    const usage = await eventoBudgetRepository.countCentroUsage(id);
    if (usage > 0) {
      throw new AppError(409, 'Centro de custo em uso — remova vínculos antes de excluir');
    }

    const deleted = await eventoBudgetRepository.deleteCentro(id);
    if (!deleted) {
      throw new AppError(404, 'Centro de custo não encontrado');
    }
  }

  async getResumo(eventoId: number): Promise<EventoBudgetResumo> {
    await eventoService.findById(eventoId);
    const itens = await eventoBudgetRepository.findItemsByEventoId(eventoId);

    const valorPrevisto = roundMoney(itens.reduce((sum, item) => sum + item.valor_previsto, 0));
    const valorRealizado = roundMoney(itens.reduce((sum, item) => sum + item.valor_realizado, 0));

    return {
      evento_id: eventoId,
      valor_previsto: valorPrevisto,
      valor_realizado: valorRealizado,
      variacao: roundMoney(valorRealizado - valorPrevisto),
      itens,
      por_centro_custo: eventoBudgetRepository.buildPorCentroCusto(itens),
    };
  }

  async listItens(eventoId: number): Promise<EventoBudgetItemPublic[]> {
    await eventoService.findById(eventoId);
    return eventoBudgetRepository.findItemsByEventoId(eventoId);
  }

  async findItemById(eventoId: number, id: number): Promise<EventoBudgetItemPublic> {
    await eventoService.findById(eventoId);
    const item = await eventoBudgetRepository.findItemById(id, eventoId);
    if (!item) {
      throw new AppError(404, 'Item de budget não encontrado');
    }
    return item;
  }

  async createItem(
    eventoId: number,
    data: CreateEventoBudgetItemInput,
  ): Promise<EventoBudgetItemPublic> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertBudgetEditable(evento);

    if (data.centro_custo_id != null) {
      await this.assertCentroAtivo(data.centro_custo_id);
    }

    return sequelize.transaction(async (transaction) => {
      const item = await eventoBudgetRepository.createItem(eventoId, data, transaction);
      await eventoBudgetRepository.syncEventoTotais(eventoId, transaction);
      return item;
    });
  }

  async updateItem(
    eventoId: number,
    id: number,
    data: UpdateEventoBudgetItemInput,
  ): Promise<EventoBudgetItemPublic> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertBudgetEditable(evento);
    await this.findItemById(eventoId, id);

    if (data.centro_custo_id !== undefined && data.centro_custo_id !== null) {
      await this.assertCentroAtivo(data.centro_custo_id);
    }

    return sequelize.transaction(async (transaction) => {
      const updated = await eventoBudgetRepository.updateItem(id, data, transaction);
      if (!updated) {
        throw new AppError(404, 'Item de budget não encontrado');
      }
      await eventoBudgetRepository.syncEventoTotais(eventoId, transaction);
      return updated;
    });
  }

  async deleteItem(eventoId: number, id: number): Promise<void> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertBudgetEditable(evento);
    await this.findItemById(eventoId, id);

    await sequelize.transaction(async (transaction) => {
      const deleted = await eventoBudgetRepository.deleteItem(id, eventoId, transaction);
      if (!deleted) {
        throw new AppError(404, 'Item de budget não encontrado');
      }
      await eventoBudgetRepository.syncEventoTotais(eventoId, transaction);
    });
  }

  private async assertCentroNomeAvailable(nome: string, excludeId?: number): Promise<void> {
    const existing = await eventoBudgetRepository.findCentroByNome(nome, excludeId);
    if (existing) {
      throw new AppError(409, 'Já existe centro de custo com este nome');
    }
  }

  private async assertCentroAtivo(id: number): Promise<void> {
    const centro = await this.findCentroById(id);
    if (!centro.ativo) {
      throw new AppError(409, 'Centro de custo inativo');
    }
  }
}

export const eventoBudgetService = new EventoBudgetService();
