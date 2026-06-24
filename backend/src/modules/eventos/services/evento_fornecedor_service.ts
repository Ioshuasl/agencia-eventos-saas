import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { fornecedoresPublic } from '../../fornecedores/fornecedores_public.js';
import type { EventoPublic } from '../interfaces/evento_interface.js';
import type {
  CreateEventoFornecedorInput,
  EventoFornecedorAttributes,
  UpdateEventoFornecedorInput,
} from '../interfaces/evento_fornecedor_interface.js';
import { eventoFornecedorRepository } from '../repositories/evento_fornecedor_repository.js';
import { eventoRepository } from '../repositories/evento_repository.js';
import { eventoService } from './evento_service.js';

export interface EventoFornecedorParticipacaoResumo extends EventoFornecedorAttributes {
  evento_nome: string;
  evento_status: string;
  evento_data_inicio: Date;
  evento_data_fim: Date;
}

export class EventoFornecedorService {
  async list(eventoId: number): Promise<EventoFornecedorAttributes[]> {
    await eventoService.findById(eventoId);
    return eventoFornecedorRepository.findByEventoId(eventoId);
  }

  async findById(eventoId: number, id: number): Promise<EventoFornecedorAttributes> {
    await eventoService.findById(eventoId);
    const vinculo = await eventoFornecedorRepository.findById(id, eventoId);
    if (!vinculo) {
      throw new AppError(404, 'Vínculo fornecedor-evento não encontrado');
    }
    return vinculo;
  }

  async create(
    eventoId: number,
    data: CreateEventoFornecedorInput,
  ): Promise<EventoFornecedorAttributes> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertFornecedoresEditable(evento);

    await fornecedoresPublic.findById(data.fornecedor_id);

    return sequelize.transaction(async (transaction) => {
      const existing = await eventoFornecedorRepository.findByFornecedorId(
        eventoId,
        data.fornecedor_id,
        undefined,
        transaction,
      );
      if (existing) {
        throw new AppError(409, 'Fornecedor já vinculado a este evento');
      }

      return eventoFornecedorRepository.create(eventoId, data, transaction);
    });
  }

  async update(
    eventoId: number,
    id: number,
    data: UpdateEventoFornecedorInput,
  ): Promise<EventoFornecedorAttributes> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertFornecedoresEditable(evento);
    await this.findById(eventoId, id);

    if (data.fornecedor_id !== undefined) {
      await fornecedoresPublic.findById(data.fornecedor_id);
    }

    return sequelize.transaction(async (transaction) => {
      if (data.fornecedor_id !== undefined) {
        const existing = await eventoFornecedorRepository.findByFornecedorId(
          eventoId,
          data.fornecedor_id,
          id,
          transaction,
        );
        if (existing) {
          throw new AppError(409, 'Fornecedor já vinculado a este evento');
        }
      }

      const updated = await eventoFornecedorRepository.update(id, data, transaction);
      if (!updated) {
        throw new AppError(404, 'Vínculo fornecedor-evento não encontrado');
      }
      return updated;
    });
  }

  async delete(eventoId: number, id: number): Promise<void> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertFornecedoresEditable(evento);
    await this.findById(eventoId, id);

    const deleted = await sequelize.transaction((transaction) =>
      eventoFornecedorRepository.delete(id, eventoId, transaction),
    );

    if (!deleted) {
      throw new AppError(404, 'Vínculo fornecedor-evento não encontrado');
    }
  }

  async assertFornecedorInEvento(fornecedorId: number, eventoId: number): Promise<void> {
    await eventoService.findById(eventoId);

    const exists = await eventoFornecedorRepository.existsByFornecedorAndEvento(
      fornecedorId,
      eventoId,
    );
    if (!exists) {
      throw new AppError(404, 'Fornecedor não participou deste evento');
    }
  }

  async listByFornecedorId(fornecedorId: number): Promise<EventoFornecedorParticipacaoResumo[]> {
    const vinculos = await eventoFornecedorRepository.findAllByFornecedorId(fornecedorId);
    if (vinculos.length === 0) return [];

    const eventoIds = [...new Set(vinculos.map((item) => item.evento_id))];
    const eventos = await eventoRepository.findByIds(eventoIds);
    const eventoMap = new Map(eventos.map((evento) => [evento.id, evento]));

    return vinculos.map((vinculo) => this.toParticipacaoResumo(vinculo, eventoMap.get(vinculo.evento_id)));
  }

  async listByFornecedorIdPaginated(
    fornecedorId: number,
    offset: number,
    limit: number,
  ): Promise<{ rows: EventoFornecedorParticipacaoResumo[]; count: number }> {
    const { rows, count } = await eventoFornecedorRepository.findAndCountAllByFornecedorId(
      fornecedorId,
      offset,
      limit,
    );
    if (rows.length === 0) {
      return { rows: [], count };
    }

    const eventoIds = [...new Set(rows.map((item) => item.evento_id))];
    const eventos = await eventoRepository.findByIds(eventoIds);
    const eventoMap = new Map(eventos.map((evento) => [evento.id, evento]));

    return {
      count,
      rows: rows.map((vinculo) => this.toParticipacaoResumo(vinculo, eventoMap.get(vinculo.evento_id))),
    };
  }

  async getParticipacaoByFornecedorAndEvento(
    fornecedorId: number,
    eventoId: number,
  ): Promise<{ evento: EventoPublic; participacao: EventoFornecedorAttributes }> {
    await this.assertFornecedorInEvento(fornecedorId, eventoId);

    const [evento, participacao] = await Promise.all([
      eventoService.findById(eventoId),
      eventoFornecedorRepository.findByFornecedorAndEvento(fornecedorId, eventoId),
    ]);

    if (!participacao) {
      throw new AppError(404, 'Fornecedor não participou deste evento');
    }

    return { evento, participacao };
  }

  private toParticipacaoResumo(
    vinculo: EventoFornecedorAttributes,
    evento?: Awaited<ReturnType<typeof eventoRepository.findByIds>>[number],
  ): EventoFornecedorParticipacaoResumo {
    return {
      ...vinculo,
      evento_nome: evento?.nome ?? '',
      evento_status: evento?.status ?? '',
      evento_data_inicio: evento?.data_inicio ?? new Date(0),
      evento_data_fim: evento?.data_fim ?? new Date(0),
    };
  }
}

export const eventoFornecedorService = new EventoFornecedorService();
