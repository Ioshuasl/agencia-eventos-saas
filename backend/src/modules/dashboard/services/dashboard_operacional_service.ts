import {
  equipePublic,
  PONTO_TIPO,
  type PontoAttributes,
  type PontoTipo,
} from '../../equipe/equipe_public.js';
import type { EventoListItem } from '../../eventos/eventos_public.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import type {
  DashboardDiariaStatus,
  DashboardEquipeStatusEvento,
  DashboardEventoResumo,
  DashboardOperacionalResponse,
  EquipeStatusDiaria,
} from '../interfaces/dashboard_interface.js';

function hasTipo(tipos: PontoTipo[], tipo: PontoTipo): boolean {
  return tipos.includes(tipo);
}

function classifyDiariaPontoStatus(pontos: PontoAttributes[]): EquipeStatusDiaria {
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

function toEventoResumo(evento: EventoListItem): DashboardEventoResumo {
  return {
    id: evento.id,
    nome: evento.nome,
    status: evento.status,
    data_inicio: evento.data_inicio,
    data_fim: evento.data_fim,
    cliente_id: evento.cliente_id,
  };
}

function buildResumoStatus(diarias: DashboardDiariaStatus[]): DashboardEquipeStatusEvento['resumo'] {
  return diarias.reduce(
    (acc, diaria) => {
      acc[diaria.status] += 1;
      return acc;
    },
    { completo: 0, pendente: 0, inconsistente: 0 },
  );
}

export class DashboardOperacionalService {
  async getResumo(): Promise<DashboardOperacionalResponse> {
    const eventos = await eventosPublic.listAtivos();
    const items = eventos.map(toEventoResumo);

    const equipesStatus = await Promise.all(
      eventos.map((evento) => this.buildEquipeStatus(evento)),
    );

    const membrosAlocados = equipesStatus.reduce(
      (sum, equipe) => sum + equipe.membros_alocados,
      0,
    );
    const diariasPendentes = equipesStatus.reduce(
      (sum, equipe) => sum + equipe.resumo.pendente,
      0,
    );

    return {
      eventos_ativos: {
        total: items.length,
        items,
      },
      equipes_status: equipesStatus,
      totais: {
        eventos_ativos: items.length,
        membros_alocados: membrosAlocados,
        diarias_pendentes: diariasPendentes,
      },
    };
  }

  private async buildEquipeStatus(evento: EventoListItem): Promise<DashboardEquipeStatusEvento> {
    const [diarias, membros] = await Promise.all([
      equipePublic.listDiariasByEventoId(evento.id),
      eventosPublic.listMembrosByEventoId(evento.id),
    ]);

    const membroIdByEventoMembroId = new Map(
      membros.map((membro) => [membro.id, membro.membro_id]),
    );

    const diariasStatus = await Promise.all(
      diarias.map(async (diaria) => {
        const pontos = await equipePublic.listPontosByDiariaId(diaria.id);
        const membroId = membroIdByEventoMembroId.get(diaria.evento_membro_id) ?? 0;

        return {
          diaria_id: diaria.id,
          evento_membro_id: diaria.evento_membro_id,
          membro_id: membroId,
          data: diaria.data,
          status: classifyDiariaPontoStatus(pontos),
        };
      }),
    );

    return {
      evento_id: evento.id,
      evento_nome: evento.nome,
      membros_alocados: membros.length,
      diarias: diariasStatus,
      resumo: buildResumoStatus(diariasStatus),
    };
  }
}

export const dashboardOperacionalService = new DashboardOperacionalService();
