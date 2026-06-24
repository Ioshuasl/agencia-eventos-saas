import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { userService } from '../../users/users_public.js';
import { EVENTO_CRONOGRAMA_ETAPA_STATUS } from '../enum/index.js';
import type {
  CreateEventoCronogramaEtapaInput,
  EventoCronogramaEtapaAttributes,
  UpdateEventoCronogramaEtapaInput,
} from '../interfaces/evento_cronograma_interface.js';
import { eventoCronogramaRepository } from '../repositories/evento_cronograma_repository.js';
import { eventoService } from './evento_service.js';

export class EventoCronogramaService {
  async list(eventoId: number): Promise<EventoCronogramaEtapaAttributes[]> {
    await eventoService.findById(eventoId);
    return eventoCronogramaRepository.findByEventoId(eventoId);
  }

  async findById(eventoId: number, id: number): Promise<EventoCronogramaEtapaAttributes> {
    await eventoService.findById(eventoId);
    const etapa = await eventoCronogramaRepository.findById(id, eventoId);
    if (!etapa) {
      throw new AppError(404, 'Etapa do cronograma não encontrada');
    }
    return etapa;
  }

  async create(
    eventoId: number,
    data: CreateEventoCronogramaEtapaInput,
  ): Promise<EventoCronogramaEtapaAttributes> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertCronogramaEditable(evento);

    if (data.responsavel_user_id != null) {
      await this.assertResponsavelExists(data.responsavel_user_id);
    }

    return sequelize.transaction(async (transaction) => {
      const ordem =
        data.ordem ?? (await eventoCronogramaRepository.findMaxOrdem(eventoId, transaction)) + 1;

      if (await eventoCronogramaRepository.ordemExists(eventoId, ordem, undefined, transaction)) {
        throw new AppError(409, 'Já existe etapa com esta ordem no cronograma');
      }

      return eventoCronogramaRepository.create(
        eventoId,
        {
          ...data,
          ordem,
          status: data.status ?? EVENTO_CRONOGRAMA_ETAPA_STATUS.PENDENTE,
        },
        transaction,
      );
    });
  }

  async update(
    eventoId: number,
    id: number,
    data: UpdateEventoCronogramaEtapaInput,
  ): Promise<EventoCronogramaEtapaAttributes> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertCronogramaEditable(evento);
    await this.findById(eventoId, id);

    if (data.responsavel_user_id !== undefined && data.responsavel_user_id !== null) {
      await this.assertResponsavelExists(data.responsavel_user_id);
    }

    return sequelize.transaction(async (transaction) => {
      if (data.ordem !== undefined) {
        const exists = await eventoCronogramaRepository.ordemExists(
          eventoId,
          data.ordem,
          id,
          transaction,
        );
        if (exists) {
          throw new AppError(409, 'Já existe etapa com esta ordem no cronograma');
        }
      }

      const updated = await eventoCronogramaRepository.update(id, data, transaction);
      if (!updated) {
        throw new AppError(404, 'Etapa do cronograma não encontrada');
      }
      return updated;
    });
  }

  async delete(eventoId: number, id: number): Promise<void> {
    const evento = await eventoService.findById(eventoId);
    eventoService.assertCronogramaEditable(evento);
    await this.findById(eventoId, id);

    const deleted = await sequelize.transaction((transaction) =>
      eventoCronogramaRepository.delete(id, eventoId, transaction),
    );

    if (!deleted) {
      throw new AppError(404, 'Etapa do cronograma não encontrada');
    }
  }

  private async assertResponsavelExists(userId: number): Promise<void> {
    await userService.findById(userId);
  }
}

export const eventoCronogramaService = new EventoCronogramaService();
