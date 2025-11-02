export interface EventoFornecedorInterface {
  id: number;
  evento_id: number;
  fornecedor_id: number;
  valor: number;
  data_previsao_pagamento: string | null; 
}