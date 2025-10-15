export interface EventoPromotoraInterface {
  id: number;
  evento_id: number;
  promotora_id: number;
  cache: number | null;
  gastos_extras: number;
  descontos: number;
  fotos: string | null;
  relatorio: string | null;
  valor_pago: number;
  data_pagamento: string | null;
}