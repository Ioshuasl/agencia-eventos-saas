export interface ItemEventoInterface {
  id: number;
  evento_id: number;
  descricao: string;
  tipo_unidade: string;
  quantidade: number;
  valor_unitario: number;
  valor_total: number;
}

export type ItemEventoCreationPayload = Omit<ItemEventoInterface, 'id' | 'evento_id' | 'valor_total'>;