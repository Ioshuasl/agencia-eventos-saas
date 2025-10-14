import { Optional } from 'sequelize';

/**
 * Interface para os atributos da relação Evento-Fornecedor.
 */
export interface EventoFornecedorInterface {
  id: number;
  evento_id: number;
  fornecedor_id: number;
  item_descricao: string;
  valor: number;
  data_pagamento: Date | null;
}

/**
 * Interface para a criação da relação Evento-Fornecedor.
 */
export interface EventoFornecedorCreationInterface 
  extends Optional<EventoFornecedorInterface, 'id' | 'data_pagamento'> {}