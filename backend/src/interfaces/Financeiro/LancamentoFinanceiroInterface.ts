import { Optional } from 'sequelize';
import { LancamentoTipoEnum } from '../../enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../../enum/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../../enum/LancamentoStatusEnum';

/**
 * Interface para os atributos de um Lançamento Financeiro.
 */
export interface LancamentoFinanceiroInterface {
  id: number;
  codigo_evento: string | null;
  tipo: LancamentoTipoEnum;
  categoria_entidade: CategoriaEntidadeEnum;
  entidade_id: number | null;
  
  // Novo campo para categoria dinâmica (ex: Aluguel, Luz)
  categoria_financeira_id: number | null;

  recorrencia_id: number | null;

  descricao: string;
  valor: number;
  data_vencimento: Date | null;
  data_liquidacao: Date | null;
  status: LancamentoStatusEnum;
  forma_pagamento: string | null;
  usuario_lancamento: number | null;
  evento_id: number | null;
  evento_promotora_id: number | null;
  evento_fornecedor_id: number | null;
}

/**
 * Interface para a criação de um Lançamento Financeiro.
 */
export interface LancamentoFinanceiroCreationInterface 
  extends Optional<LancamentoFinanceiroInterface, 
    'id' | 
    'codigo_evento' | 
    'entidade_id' | 
    'categoria_financeira_id' | // Adicionado como opcional na criação
    'data_vencimento' | 
    'data_liquidacao' | 
    'status' | 
    'forma_pagamento' | 
    'usuario_lancamento' | 
    'evento_id' | 
    'evento_promotora_id' | 
    'evento_fornecedor_id'
  > {}