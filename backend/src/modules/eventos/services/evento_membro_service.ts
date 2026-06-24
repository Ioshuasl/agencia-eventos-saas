import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { equipePublic } from '../../equipe/equipe_public.js';
import { EVENTO_MEMBRO_STATUS } from '../enum/index.js';
import type {
  CreateEventoMembroInput,
  EventoMembroAttributes,
  UpdateEventoMembroInput,
} from '../interfaces/evento_membro_interface.js';
import { eventoMembroRepository } from '../repositories/evento_membro_repository.js';
import { eventoService } from './evento_service.js';

export class EventoMembroService {
  async list(eventoId: number): Promise<EventoMembroAttributes[]> {
    await eventoService.findById(eventoId);
    return eventoMembroRepository.findByEventoId(eventoId);
  }

  async findById(eventoId: number, id: number): Promise<EventoMembroAttributes> {
    await eventoService.findById(eventoId);
    const vinculo = await eventoMembroRepository.findById(id, eventoId);
    if (!vinculo) {
      throw new AppError(404, 'Vínculo membro-evento não encontrado');
    }
    return vinculo;
  }

  async findByIdOnly(id: number): Promise<EventoMembroAttributes> {
    const vinculo = await eventoMembroRepository.findByIdOnly(id);
    if (!vinculo) {
      throw new AppError(404, 'Vínculo membro-evento não encontrado');
    }
    return vinculo;
  }

  async create(
    eventoId: number,
    data: CreateEventoMembroInput,
  ): Promise<EventoMembroAttributes> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertMembrosEditable(evento);

    await this.assertMembroAtivo(data.membro_id);
    await equipePublic.findFuncaoById(data.funcao_id);

    return sequelize.transaction(async (transaction) => {
      const existing = await eventoMembroRepository.findByMembroId(
        eventoId,
        data.membro_id,
        undefined,
        transaction,
      );
      if (existing) {
        throw new AppError(409, 'Membro já vinculado a este evento');
      }

      return eventoMembroRepository.create(
        eventoId,
        {
          ...data,
          status: data.status ?? EVENTO_MEMBRO_STATUS.ALOCADO,
        },
        transaction,
      );
    });
  }

  async update(
    eventoId: number,
    id: number,
    data: UpdateEventoMembroInput,
  ): Promise<EventoMembroAttributes> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertMembrosEditable(evento);
    await this.findById(eventoId, id);

    if (data.membro_id !== undefined) {
      await this.assertMembroAtivo(data.membro_id);
    }

    if (data.funcao_id !== undefined) {
      await equipePublic.findFuncaoById(data.funcao_id);
    }

    return sequelize.transaction(async (transaction) => {
      if (data.membro_id !== undefined) {
        const existing = await eventoMembroRepository.findByMembroId(
          eventoId,
          data.membro_id,
          id,
          transaction,
        );
        if (existing) {
          throw new AppError(409, 'Membro já vinculado a este evento');
        }
      }

      const updated = await eventoMembroRepository.update(id, data, transaction);
      if (!updated) {
        throw new AppError(404, 'Vínculo membro-evento não encontrado');
      }
      return updated;
    });
  }

  async delete(eventoId: number, id: number): Promise<void> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertMembrosEditable(evento);
    await this.findById(eventoId, id);

    const deleted = await sequelize.transaction((transaction) =>
      eventoMembroRepository.delete(id, eventoId, transaction),
    );

    if (!deleted) {
      throw new AppError(404, 'Vínculo membro-evento não encontrado');
    }
  }

  private async assertMembroAtivo(membroId: number): Promise<void> {
    const membro = await equipePublic.findMembroById(membroId);
    if (!membro.ativo) {
      throw new AppError(409, 'Membro inativo não pode ser vinculado ao evento');
    }
  }
}

export const eventoMembroService = new EventoMembroService();
