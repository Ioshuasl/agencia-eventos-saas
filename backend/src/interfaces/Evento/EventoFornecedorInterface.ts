import { Optional } from 'sequelize';

/**
 * Interface para os atributos da relação Evento-Fornecedor.
 */
export interface EventoFornecedorInterface {
  id: number;
  evento_id: number;
  fornecedor_id: number;
  valor: number;
  data_previsao_pagamento: Date | null;
  observacao: string | null; // <-- ADICIONADO
}

/**
 * Interface para a criação da relação Evento-Fornecedor.
 */
export interface EventoFornecedorCreationInterface 
  extends Optional<EventoFornecedorInterface, 'id' | 'data_previsao_pagamento' | 'observacao'> {} // <-- 'observacao' ADICIONADO AQUI