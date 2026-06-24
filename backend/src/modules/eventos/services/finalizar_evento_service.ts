import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  equipePublic,
  PONTO_TIPO,
  type PontoAttributes,
  type PontoTipo,
} from '../../equipe/equipe_public.js';
import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import { EVENTO_STATUS } from '../enum/index.js';
import type { FinalizarEventoResult } from '../interfaces/finalizar_evento_interface.js';
import { eventoRepository } from '../repositories/evento_repository.js';
import { eventoService } from './evento_service.js';

export class FinalizarEventoService {
  async finalizar(eventoId: number): Promise<FinalizarEventoResult> {
    const current = await eventoService.findById(eventoId);
    this.assertFinalizavel(current.status);

    const diarias = await equipePublic.listDiariasByEventoId(eventoId);
    await this.assertDiariasConcluidas(diarias.map((diaria) => diaria.id));

    return sequelize.transaction(async (transaction) => {
      const updated = await eventoRepository.update(
        eventoId,
        { status: EVENTO_STATUS.FINALIZADO },
        transaction,
      );
      if (!updated) {
        throw new AppError(404, 'Evento não encontrado');
      }

      await financeiroPublic.gerarPagamentosMembrosParaEvento(eventoId, transaction);

      return updated;
    });
  }

  private assertFinalizavel(status: string): void {
    if (status === EVENTO_STATUS.FINALIZADO) {
      throw new AppError(409, 'Evento já está finalizado');
    }
    if (status === EVENTO_STATUS.CANCELADO) {
      throw new AppError(409, 'Evento cancelado não pode ser finalizado');
    }
    if (status !== EVENTO_STATUS.EM_ANDAMENTO) {
      throw new AppError(409, 'Evento só pode ser finalizado em andamento');
    }
  }

  private async assertDiariasConcluidas(diariaIds: number[]): Promise<void> {
    const pendentes: number[] = [];

    for (const diariaId of diariaIds) {
      const pontos = await equipePublic.listPontosByDiariaId(diariaId);
      const tipos = pontos.map((ponto) => ponto.tipo);

      if (!tipos.includes(PONTO_TIPO.SAIDA)) {
        pendentes.push(diariaId);
        continue;
      }

      this.assertPontosCompletos(pontos, diariaId);
    }

    if (pendentes.length > 0) {
      throw new AppError(
        409,
        `Existem diárias pendentes de conclusão (sem ponto de saída): ${pendentes.join(', ')}`,
      );
    }
  }

  private assertPontosCompletos(pontos: PontoAttributes[], diariaId: number): void {
    const tipos = pontos.map((ponto) => ponto.tipo);
    const has = (tipo: PontoTipo) => tipos.includes(tipo);

    if (!has(PONTO_TIPO.ENTRADA)) {
      throw new AppError(409, `Diária ${diariaId} sem ponto de entrada registrado`);
    }
    if (!has(PONTO_TIPO.SAIDA)) {
      throw new AppError(409, `Diária ${diariaId} sem ponto de saída registrado`);
    }
    if (has(PONTO_TIPO.INTERVALO_INICIO) && !has(PONTO_TIPO.INTERVALO_FIM)) {
      throw new AppError(
        409,
        `Diária ${diariaId} com intervalo iniciado — registre o fim do intervalo antes da saída`,
      );
    }
  }
}

export const finalizarEventoService = new FinalizarEventoService();
