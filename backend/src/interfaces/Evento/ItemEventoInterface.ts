import { Optional } from 'sequelize';

export interface ItemEventoInterface {
  id?: number;
  evento_id?: number;
  data?: Date | string | null;
  descricao?: string | null; // Opcional
  tipo_unidade?: string | null; // Opcional
  quantidade?: number | null; // Opcional
  valor_unitario: number; // Obrigatório
  valor_total?: number | null;
  uniforme_id?: number | null;
}

export interface ItemEventoCreationInterface 
  extends Optional<ItemEventoInterface, 'id' | 'valor_total' | 'uniforme_id' | 'descricao' | 'tipo_unidade' | 'quantidade'> {}