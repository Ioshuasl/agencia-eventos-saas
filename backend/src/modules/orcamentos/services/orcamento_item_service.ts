import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import type {
  CreateOrcamentoItemInput,
  OrcamentoItemAttributes,
  UpdateOrcamentoItemInput,
} from '../interfaces/orcamento_item_interface.js';
import { orcamentoItemRepository } from '../repositories/orcamento_item_repository.js';
import { orcamentoRepository } from '../repositories/orcamento_repository.js';
import { orcamentoService } from './orcamento_service.js';

export class OrcamentoItemService {
  async list(orcamentoId: number): Promise<OrcamentoItemAttributes[]> {
    await orcamentoService.findById(orcamentoId);
    return orcamentoItemRepository.findByOrcamentoId(orcamentoId);
  }

  async findById(orcamentoId: number, id: number): Promise<OrcamentoItemAttributes> {
    await orcamentoService.findById(orcamentoId);
    const item = await orcamentoItemRepository.findById(id, orcamentoId);
    if (!item) {
      throw new AppError(404, 'Item de orçamento não encontrado');
    }
    return item;
  }

  async create(
    orcamentoId: number,
    data: CreateOrcamentoItemInput,
  ): Promise<OrcamentoItemAttributes> {
    const orcamento = await orcamentoService.findById(orcamentoId);
    orcamentoService.assertEditable(orcamento);

    return sequelize.transaction(async (transaction) => {
      const created = await orcamentoItemRepository.create(orcamentoId, data, transaction);
      await orcamentoRepository.recalculateTotal(orcamentoId, transaction);
      return created;
    });
  }

  async update(
    orcamentoId: number,
    id: number,
    data: UpdateOrcamentoItemInput,
  ): Promise<OrcamentoItemAttributes> {
    const orcamento = await orcamentoService.findById(orcamentoId);
    orcamentoService.assertEditable(orcamento);
    await this.findById(orcamentoId, id);

    return sequelize.transaction(async (transaction) => {
      const updated = await orcamentoItemRepository.update(id, data, transaction);
      if (!updated) {
        throw new AppError(404, 'Item de orçamento não encontrado');
      }
      await orcamentoRepository.recalculateTotal(orcamentoId, transaction);
      return updated;
    });
  }

  async delete(orcamentoId: number, id: number): Promise<void> {
    const orcamento = await orcamentoService.findById(orcamentoId);
    orcamentoService.assertEditable(orcamento);
    await this.findById(orcamentoId, id);

    const deleted = await sequelize.transaction(async (transaction) => {
      const ok = await orcamentoItemRepository.delete(id, orcamentoId, transaction);
      if (ok) {
        await orcamentoRepository.recalculateTotal(orcamentoId, transaction);
      }
      return ok;
    });

    if (!deleted) {
      throw new AppError(404, 'Item de orçamento não encontrado');
    }
  }
}

export const orcamentoItemService = new OrcamentoItemService();
