import type { MovimentacaoItem, MovimentacaoTotais } from '../../financeiro/interfaces/movimentacao_interface.js';
import { RELATORIO_DOMINIO, type RelatorioDominio } from '../enum/relatorio_dominio_enum.js';

export interface RelatorioFiltros {
  dominio: RelatorioDominio;
  evento_id?: number;
  user_id?: number;
  data_inicio?: string;
  data_fim?: string;
  template_tipo?: string;
  tipo?: string;
  status?: string;
  page: number;
  limit: number;
}

export interface RelatorioFormularioItem {
  resposta_id: number;
  template_nome: string;
  template_tipo: string;
  evento_id: number;
  diaria_id: number | null;
  ponto_id: number | null;
  user_id: number;
  enviado_em: string;
  campos_preenchidos: number;
}

export interface RelatorioFormularioResumo {
  total_respostas: number;
  total_campos: number;
  membros_distintos: number;
  por_template_tipo: Record<string, number>;
}

export interface RelatorioFinanceiroResumo {
  total_movimentacoes: number;
  totais: MovimentacaoTotais;
  por_status: Record<string, number>;
}

export interface RelatorioOperacionalItem {
  diaria_id: number;
  evento_id: number;
  data: string;
  respostas: number;
}

export interface RelatorioOperacionalResumo {
  evento_id: number | null;
  total_diarias: number;
  total_respostas: number;
  diarias_com_resposta: number;
}

export interface RelatorioPaginacao<T> {
  page: number;
  limit: number;
  total: number;
  items: T[];
}

export interface RelatorioFormulariosResponse {
  dominio: typeof RELATORIO_DOMINIO.FORMULARIOS;
  filtros: RelatorioFiltros;
  resumo: RelatorioFormularioResumo;
  dados: RelatorioPaginacao<RelatorioFormularioItem>;
}

export interface RelatorioFinanceiroResponse {
  dominio: typeof RELATORIO_DOMINIO.FINANCEIRO;
  filtros: RelatorioFiltros;
  resumo: RelatorioFinanceiroResumo;
  dados: RelatorioPaginacao<MovimentacaoItem>;
}

export interface RelatorioOperacionalResponse {
  dominio: typeof RELATORIO_DOMINIO.OPERACIONAL;
  filtros: RelatorioFiltros;
  resumo: RelatorioOperacionalResumo;
  dados: RelatorioPaginacao<RelatorioOperacionalItem>;
}

export type RelatorioQueryResponse =
  | RelatorioFormulariosResponse
  | RelatorioFinanceiroResponse
  | RelatorioOperacionalResponse;
