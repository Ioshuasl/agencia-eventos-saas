export interface ItemEventoInterface {
  id: number;
  evento_id: number;
  data: string | null;
  descricao: string;
  tipo_unidade: string;
  quantidade: number; 
  valor_unitario: number;
  valor_total: string | null;
  uniforme_id: number | null; // <-- ADICIONADO
}

export type ItemEventoCreationPayload = Omit<ItemEventoInterface, 'id' | 'evento_id' | 'valor_total'>;