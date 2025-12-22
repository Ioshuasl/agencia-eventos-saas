import { Optional } from 'sequelize';
import { PromotoraStatusAlocacaoEnum } from '../../enum/PromotoraStatusAlocacaoEnum';

export interface EventoPromotoraInterface {
  id: number;
  evento_id: number;
  promotora_id: number;
  data_pagamento: Date | null;
  status_alocacao: PromotoraStatusAlocacaoEnum;
  uniforme_id?: number | null; // <--- NOVO CAMPO
}

export interface EventoPromotoraCreationInterface 
  extends Optional<EventoPromotoraInterface, 'id' | 'data_pagamento' | 'status_alocacao' | 'uniforme_id'> {}