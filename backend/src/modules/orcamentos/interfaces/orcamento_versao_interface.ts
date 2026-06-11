import type { OrcamentoStatus } from '../enum/index.js';
import type { OrcamentoPublic } from './orcamento_interface.js';

/** Resumo de uma versão na cadeia (histórico). */
export interface OrcamentoVersaoResumo {
  id: number;
  orcamento_raiz_id: number | null;
  versao: number;
  status: OrcamentoStatus;
  nome_evento: string;
  valor_total: number;
  aprovado_em: Date | null;
  created_at?: Date;
}

export interface VersionarOrcamentoInput {
  nome_evento?: string;
  descricao?: string | null;
}

export interface VersionarOrcamentoResult {
  orcamento_raiz_id: number;
  versao_anterior_id: number;
  nova_versao: OrcamentoPublic;
}
