import type { OrcamentoStatus } from '../enum/index.js';
import type {
  CreateOrcamentoItemInput,
  OrcamentoItemAttributes,
} from './orcamento_item_interface.js';

export interface OrcamentoAttributes {
  id: number;
  cliente_id: number;
  nome_evento: string;
  descricao: string | null;
  valor_total: number;
  status: OrcamentoStatus;
  versao: number;
  orcamento_raiz_id: number | null;
  aprovado_em: Date | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateOrcamentoInput {
  cliente_id: number;
  nome_evento: string;
  descricao?: string | null;
  itens?: CreateOrcamentoItemInput[];
}

export interface UpdateOrcamentoInput {
  cliente_id?: number;
  nome_evento?: string;
  descricao?: string | null;
}

export type OrcamentoPublic = OrcamentoAttributes & {
  itens: OrcamentoItemAttributes[];
};

/** Item da listagem paginada (sem itens aninhados). */
export type OrcamentoListItem = OrcamentoAttributes;

export interface ListOrcamentosFilters {
  cliente_id?: number;
  status?: OrcamentoStatus;
  orcamento_raiz_id?: number;
  search?: string;
}
