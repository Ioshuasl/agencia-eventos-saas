import { Optional } from 'sequelize';

/**
 * Interface para os atributos da relação Evento-Fornecedor.
 */
export interface EventoFornecedorInterface {
  id: number;
  evento_id: number;
  fornecedor_id: number;
  // item_descricao: string; // <-- REMOVIDO
  valor: number;
  // data_pagamento: Date | null; // <-- REMOVIDO
  data_previsao_pagamento: Date | null; // <-- ADICIONADO
}

/**
 * Interface para a criação da relação Evento-Fornecedor.
 */
export interface EventoFornecedorCreationInterface 
  extends Optional<EventoFornecedorInterface, 'id' | 'data_previsao_pagamento'> {} // <-- ATUALIZADO