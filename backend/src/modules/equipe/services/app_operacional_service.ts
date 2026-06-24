import { format } from 'date-fns';
import { AppError } from '../../../shared/utils/app_error.js';
import { formulariosPublic } from '../../formularios/formularios_public.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import { PONTO_TIPO, type PontoTipo } from '../enum/ponto_tipo_enum.js';
import type {
  AppOperacionalDashboardResponse,
  AppOperacionalDiariaAtiva,
  AppOperacionalDiariaStatus,
} from '../interfaces/app_operacional_interface.js';
import type { DiariaAttributes } from '../interfaces/diaria_interface.js';
import type { PontoAttributes } from '../interfaces/ponto_interface.js';
import type { MembroAttributes } from '../interfaces/membro_interface.js';
import { membroRepository } from '../repositories/membro_repository.js';
import { pontoRepository } from '../repositories/ponto_repository.js';
import type { AppOperacionalQuerySchema } from '../schemas/app_operacional_schema.js';
import { diariaService } from './diaria_service.js';

function hasTipo(tipos: PontoTipo[], tipo: PontoTipo): boolean {
  return tipos.includes(tipo);
}

function classifyDiariaPontoStatus(pontos: PontoAttributes[]): AppOperacionalDiariaStatus {
  const tipos = pontos.map((ponto) => ponto.tipo);
  const uniqueTipos = new Set(tipos);

  if (uniqueTipos.size !== tipos.length) {
    return 'inconsistente';
  }

  if (pontos.length === 0 || !hasTipo(tipos, PONTO_TIPO.SAIDA)) {
    if (pontos.length > 0 && !hasTipo(tipos, PONTO_TIPO.ENTRADA)) {
      return 'inconsistente';
    }
    if (hasTipo(tipos, PONTO_TIPO.INTERVALO_FIM) && !hasTipo(tipos, PONTO_TIPO.INTERVALO_INICIO)) {
      return 'inconsistente';
    }
    return 'pendente';
  }

  if (!hasTipo(tipos, PONTO_TIPO.ENTRADA)) {
    return 'inconsistente';
  }

  if (hasTipo(tipos, PONTO_TIPO.INTERVALO_INICIO) && !hasTipo(tipos, PONTO_TIPO.INTERVALO_FIM)) {
    return 'inconsistente';
  }

  if (hasTipo(tipos, PONTO_TIPO.INTERVALO_FIM) && !hasTipo(tipos, PONTO_TIPO.INTERVALO_INICIO)) {
    return 'inconsistente';
  }

  return 'completo';
}

function resolveProximoPontoTipo(pontos: PontoAttributes[]): PontoTipo | null {
  const tipos = pontos.map((ponto) => ponto.tipo);

  if (hasTipo(tipos, PONTO_TIPO.SAIDA)) {
    return null;
  }

  if (!hasTipo(tipos, PONTO_TIPO.ENTRADA)) {
    return PONTO_TIPO.ENTRADA;
  }

  if (hasTipo(tipos, PONTO_TIPO.INTERVALO_INICIO) && !hasTipo(tipos, PONTO_TIPO.INTERVALO_FIM)) {
    return PONTO_TIPO.INTERVALO_FIM;
  }

  if (!hasTipo(tipos, PONTO_TIPO.SAIDA)) {
    return PONTO_TIPO.SAIDA;
  }

  return null;
}

function resolveAgendaRange(query: AppOperacionalQuerySchema): {
  data_inicio: string;
  data_fim: string;
  data_referencia: string;
} {
  const today = format(new Date(), 'yyyy-MM-dd');

  if (query.de || query.ate) {
    const data_inicio = query.de ?? query.ate ?? today;
    const data_fim = query.ate ?? query.de ?? today;
    return {
      data_inicio,
      data_fim,
      data_referencia: query.data ?? today,
    };
  }

  const data = query.data ?? today;
  return {
    data_inicio: data,
    data_fim: data,
    data_referencia: data,
  };
}

export class AppOperacionalService {
  async getDashboard(
    userId: number,
    query: AppOperacionalQuerySchema,
  ): Promise<AppOperacionalDashboardResponse> {
    const membro = await this.resolveMembro(userId);
    const range = resolveAgendaRange(query);
    const agenda = await diariaService.getAgendaMembro(membro.id, {
      data_inicio: range.data_inicio,
      data_fim: range.data_fim,
    });

    const diariaAtiva = await this.resolveDiariaAtiva(
      agenda.diarias,
      range.data_referencia,
    );

    const formulariosPendentes =
      diariaAtiva == null
        ? []
        : await formulariosPublic.listPendentesParaDiaria({
            diaria_id: diariaAtiva.diaria.id,
            evento_id: diariaAtiva.evento_id,
            user_id: userId,
            pontos_registrados: diariaAtiva.pontos.map((ponto) => ponto.tipo),
          });

    return {
      membro_id: membro.id,
      data_referencia: range.data_referencia,
      agenda: {
        membro_id: membro.id,
        data_inicio: range.data_inicio,
        data_fim: range.data_fim,
        diarias: agenda.diarias,
      },
      diaria_ativa: diariaAtiva,
      formularios_pendentes: formulariosPendentes,
    };
  }

  private async resolveMembro(userId: number): Promise<MembroAttributes> {
    const membro = await membroRepository.findByUserId(userId);
    if (!membro) {
      throw new AppError(403, 'Usuário não vinculado a membro');
    }
    return membro;
  }

  private async resolveDiariaAtiva(
    diarias: DiariaAttributes[],
    dataReferencia: string,
  ): Promise<AppOperacionalDiariaAtiva | null> {
    const diariasDoDia = diarias.filter((diaria) => diaria.data === dataReferencia);
    if (!diariasDoDia.length) {
      return null;
    }

    const candidatas = await Promise.all(
      diariasDoDia.map(async (diaria) => {
        const pontos = await pontoRepository.findByDiariaId(diaria.id);
        const status = classifyDiariaPontoStatus(pontos);
        return { diaria, pontos, status };
      }),
    );

    const emAndamento = candidatas
      .filter((item) => item.status === 'pendente')
      .sort((a, b) => {
        const aEntrada = hasTipo(
          a.pontos.map((ponto) => ponto.tipo),
          PONTO_TIPO.ENTRADA,
        )
          ? 0
          : 1;
        const bEntrada = hasTipo(
          b.pontos.map((ponto) => ponto.tipo),
          PONTO_TIPO.ENTRADA,
        )
          ? 0
          : 1;
        if (aEntrada !== bEntrada) {
          return aEntrada - bEntrada;
        }
        return a.diaria.hora_inicio.localeCompare(b.diaria.hora_inicio);
      });

    const ativa = emAndamento[0];
    if (!ativa) {
      return null;
    }

    const eventoMembro = await eventosPublic.findEventoMembroByIdOnly(ativa.diaria.evento_membro_id);

    return {
      diaria: ativa.diaria,
      evento_id: eventoMembro.evento_id,
      pontos: ativa.pontos,
      status: ativa.status,
      proximo_ponto_tipo: resolveProximoPontoTipo(ativa.pontos),
    };
  }
}

export const appOperacionalService = new AppOperacionalService();
