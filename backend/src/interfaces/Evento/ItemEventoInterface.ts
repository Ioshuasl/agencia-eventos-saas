import { Optional } from 'sequelize';

export interface ItemEventoInterface {
  id?: number;
  evento_id?: number;
  data?: Date | string | null;
  descricao: string;
  tipo_unidade: string;
  quantidade: number;
  valor_unitario: number;
  valor_total?: number;
  uniforme_id?: number | null; // <--- NOVO CAMPO
}

export interface ItemEventoCreationInterface extends Optional<ItemEventoInterface, 'id' | 'valor_total' | 'uniforme_id'> {}