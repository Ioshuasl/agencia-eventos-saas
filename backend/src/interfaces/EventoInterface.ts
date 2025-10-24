import { Optional } from 'sequelize';
import { EventoStatusEnum } from '../enum/EventoStatusEnum';

/**
 * Interface para os atributos de um Evento.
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
  tipo_evento: string;
  valor: number;
  valor_recebido: number | null;
  previsao_recebimento: Date | null;
  valor_promotoras: number | null;
  previsao_pagamento: Date | null;
  lucro: number | null;
}

/**
 * Interface para os atributos de criação de um Evento.
 */
export interface EventoCreationInterface 
  extends Optional<EventoInterface, 'id' | 'codigo' | 'status' | 'data_fim' | 'valor_recebido' | 'previsao_recebimento' | 'valor_promotoras' | 'previsao_pagamento' | 'lucro'> {}