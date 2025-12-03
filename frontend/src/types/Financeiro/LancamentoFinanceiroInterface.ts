import { LancamentoTipoEnum } from '../../enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../../enum/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../../enum/LancamentoStatusEnum';

export interface LancamentoFinanceiroInterface {
  id: number;
  codigo_evento: string | null;
  tipo: LancamentoTipoEnum;
  categoria_entidade: CategoriaEntidadeEnum;
  entidade_id: number | null;
  
  // --- NOVO CAMPO ADICIONADO ---
  categoria_financeira_id: number | null;
  // ----------------------------

  descricao: string;
  valor: number;
  data_vencimento: string | null;
  data_liquidacao: string | null;
  status: LancamentoStatusEnum;
  forma_pagamento: string | null;
  usuario_lancamento: number | null;

  evento_id: number | null;
  evento_promotora_id: number | null;
  evento_fornecedor_id: number | null;

  evento?: {
    id: number;
    codigo: string;
  } | null;

  // --- NOVO RELACIONAMENTO ADICIONADO ---
  categoria_financeira?: {
    id: number;
    nome: string;
  } | null;
  // ------------------------------------

  cliente?: {
    id: number;
    nome_fantasia: string;
    razao_social: string | null;
  } | null;

  promotora?: {
    id: number;
    nome: string;
  } | null;

  fornecedor?: {
    id: number;
    nome: string;
  } | null;
}