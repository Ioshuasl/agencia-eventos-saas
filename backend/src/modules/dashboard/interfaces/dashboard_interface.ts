import type { EventoStatus } from '../../eventos/enum/index.js';

export type EquipeStatusDiaria = 'completo' | 'pendente' | 'inconsistente';

export interface DashboardEventoResumo {
  id: number;
  nome: string;
  status: EventoStatus;
  data_inicio: Date;
  data_fim: Date;
  cliente_id: number;
}

export interface DashboardDiariaStatus {
  diaria_id: number;
  evento_membro_id: number;
  membro_id: number;
  data: string;
  status: EquipeStatusDiaria;
}

export interface DashboardEquipeStatusEvento {
  evento_id: number;
  evento_nome: string;
  membros_alocados: number;
  diarias: DashboardDiariaStatus[];
  resumo: {
    completo: number;
    pendente: number;
    inconsistente: number;
  };
}

export interface DashboardOperacionalResponse {
  eventos_ativos: {
    total: number;
    items: DashboardEventoResumo[];
  };
  equipes_status: DashboardEquipeStatusEvento[];
  totais: {
    eventos_ativos: number;
    membros_alocados: number;
    diarias_pendentes: number;
  };
}

export interface DashboardFinanceiroResponse {
  receitas_pagas: number;
  despesas_pagas: number;
  pendencias_recebimento: number;
  pendencias_pagamento: number;
  saldo: number;
}

export interface DashboardVolumeEventosMes {
  periodo: string;
  total: number;
}

export interface DashboardKpisPeriodo {
  data_inicio: string;
  data_fim: string;
}

export interface DashboardKpisResponse {
  periodo: DashboardKpisPeriodo;
  volume_eventos_mes: DashboardVolumeEventosMes[];
  eventos_por_status: Record<EventoStatus, number>;
  receita_total: number;
  despesa_total: number;
  margem_media: number | null;
}
