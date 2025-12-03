import { Optional } from 'sequelize';

/**
 * Interface para os atributos de um Item de Evento.
 */
export interface ItemEventoInterface {
  id?: number;
  evento_id?: number;
  data?: Date | string | null; // <--- NOVO CAMPO
  descricao: string;
  tipo_unidade: string;
  quantidade: number;
  valor_unitario: number;
  valor_total?: number;
}

/**
 * Interface para a criação de um Item de Evento.
 * 'id' e 'valor_total' são gerenciados pelo banco.
 */
export interface ItemEventoCreationInterface extends Optional<ItemEventoInterface, 'id' | 'valor_total'> {}