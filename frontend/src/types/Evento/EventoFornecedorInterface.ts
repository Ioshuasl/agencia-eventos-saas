export interface EventoFornecedorInterface {
  id: number;
  evento_id: number;
  fornecedor_id: number;
  item_descricao: string;
  valor: number;
  data_pagamento: string | null;
}