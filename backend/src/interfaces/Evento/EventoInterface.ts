// interfaces/EventoInterface.ts

import { Optional } from 'sequelize';
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';

/**
 * Interface para os atributos de um Evento.
 * (tipo_evento foi alterado para tipo_evento_id)
 */
export interface EventoInterface {
  id: number;
  codigo: string | null;
  status: EventoStatusEnum;
  cliente_id: number;
  usuario_id: number;
  data: Date;
  data_inicio: Date;
  data_fim: Date | null;
  tipo_evento_id: number;
  valor: number;
  valor_recebido: number | null;
  previsao_recebimento: Date | null;
  valor_promotoras: number | null;
  previsao_pagamento: Date | null;
  lucro: number | null;
}

/**
 * Interface para os atributos de criação de um Evento.
 * (O 'Optional' pega a alteração de tipo_evento_id automaticamente)
 */
export interface EventoCreationInterface 
  extends Optional<EventoInterface, 'id' | 'codigo' | 'status' | 'data_fim' | 'valor_recebido' | 'previsao_recebimento' | 'valor_promotoras' | 'previsao_pagamento' | 'lucro'> {}