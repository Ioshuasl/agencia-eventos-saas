import { Optional } from 'sequelize';

/**
 * Interface para os atributos da relação Evento-Promotora.
 */
export interface EventoPromotoraInterface {
  id: number;
  evento_id: number;
  promotora_id: number;
  cache: number | null;
  gastos_extras: number;
  descontos: number;
  valor_pago: number; // Gerado pelo banco
  data_pagamento: Date | null;
}

/**
 * Interface para a criação da relação Evento-Promotora.
 */
export interface EventoPromotoraCreationInterface 
  extends Optional<EventoPromotoraInterface, 'id' | 'cache' | 'gastos_extras' | 'descontos' | 'valor_pago' | 'data_pagamento'> {}