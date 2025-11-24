import { Optional } from 'sequelize';
import { PromotoraStatusAlocacaoEnum } from '../../enum/PromotoraStatusAlocacaoEnum';

/**
 * Interface para os atributos da relação Evento-Promotora (Alocação).
 * Representa o vínculo/contrato principal da promotora com o evento.
 * Os valores diários (cachê, gastos) ficarão em outro model.
 */
export interface EventoPromotoraInterface {
  id: number;
  evento_id: number;
  promotora_id: number;
  data_pagamento: Date | null; // Data do pagamento consolidado (soma de todas as diárias)
  status_alocacao: PromotoraStatusAlocacaoEnum;
}

/**
 * Interface para a criação da relação Evento-Promotora (Alocação).
 */
export interface EventoPromotoraCreationInterface 
  extends Optional<EventoPromotoraInterface, 'id' | 'data_pagamento' | 'status_alocacao'> {}