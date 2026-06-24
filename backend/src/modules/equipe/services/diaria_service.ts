import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import type {
  CreateDiariaInput,
  DiariaAttributes,
  ListDiariasFilters,
  UpdateDiariaInput,
} from '../interfaces/diaria_interface.js';
import { diariaRepository } from '../repositories/diaria_repository.js';
import type {
  AgendaMembroQuerySchema,
  ListDiariasQuerySchema,
} from '../schemas/diaria_schema.js';
import { membroService } from './membro_service.js';

export class DiariaService {
  async create(data: CreateDiariaInput): Promise<DiariaAttributes> {
    await eventosPublic.findEventoMembroByIdOnly(data.evento_membro_id);
    return diariaRepository.create(data);
  }

  async list(query: ListDiariasQuerySchema): Promise<PaginatedResult<DiariaAttributes>> {
    const pagination = parsePagination(query);
    const filters: ListDiariasFilters = {
      evento_membro_id: query.evento_membro_id,
      membro_id: query.membro_id,
      data: query.data,
    };

    const { rows, count } = await diariaRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async findById(id: number): Promise<DiariaAttributes> {
    const diaria = await diariaRepository.findById(id);
    if (!diaria) {
      throw new AppError(404, 'Diária não encontrada');
    }
    return diaria;
  }

  async update(id: number, data: UpdateDiariaInput): Promise<DiariaAttributes> {
    await this.findById(id);

    if (data.evento_membro_id !== undefined) {
      await eventosPublic.findEventoMembroByIdOnly(data.evento_membro_id);
    }

    const updated = await diariaRepository.update(id, data);
    if (!updated) {
      throw new AppError(404, 'Diária não encontrada');
    }
    return updated;
  }

  async delete(id: number): Promise<void> {
    await this.findById(id);
    const deleted = await diariaRepository.delete(id);
    if (!deleted) {
      throw new AppError(404, 'Diária não encontrada');
    }
  }

  async listByEventoId(eventoId: number): Promise<DiariaAttributes[]> {
    return diariaRepository.findByEventoId(eventoId);
  }

  async getAgendaMembro(
    membroId: number,
    query: AgendaMembroQuerySchema,
  ): Promise<{ membro_id: number; diarias: DiariaAttributes[] }> {
    await membroService.findById(membroId);
    const diarias = await diariaRepository.findByMembroId(membroId, {
      data_inicio: query.data_inicio,
      data_fim: query.data_fim,
    });
    return { membro_id: membroId, diarias };
  }
}

export const diariaService = new DiariaService();
