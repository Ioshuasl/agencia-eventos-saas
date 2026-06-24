import type { EventoMembroStatus } from '../../eventos/enum/index.js';
import type { DiariaAttributes } from './diaria_interface.js';
import type { PontoAttributes } from './ponto_interface.js';

export interface MembroHistoricoEventoResumo {
  id: number;
  nome: string;
  status: string;
  data_inicio: string;
  data_fim: string;
}

export interface MembroHistoricoEventoItem {
  evento_membro_id: number;
  evento_id: number;
  funcao_id: number;
  valor_diaria_base: number;
  status: EventoMembroStatus;
  evento: MembroHistoricoEventoResumo;
}

/** Placeholder até FIN-04 — pagamentos vinculados ao membro. */
export type MembroHistoricoPagamentoItem = Record<string, never>;

export interface MembroHistoricoPublic {
  membro_id: number;
  eventos: MembroHistoricoEventoItem[];
  diarias: DiariaAttributes[];
  pontos: PontoAttributes[];
  /** Vazio até FIN-04 implementar consulta de pagamentos do membro. */
  pagamentos: MembroHistoricoPagamentoItem[];
}
