import { Optional } from 'sequelize';
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';

export interface EventoInterface {
  id: number;
  codigo: string;
  status: EventoStatusEnum;
  cliente_id: number;
  usuario_id: number;
  data: Date;
  data_inicio: string; // Alterado para string (Data apenas)
  data_fim: string | null; // Alterado para string (Data apenas)
  tipo_evento_id: number;
  valor: number;
  previsao_recebimento: Date | null;
  lucro: number | null;
  manter_valor_manual: boolean;
  link_localizacao: string | null;
  // Novos campos adicionados
  local_evento: string | null;
  cidade_evento: string | null;
  uf_evento: string | null;
}

export interface EventoCreationInterface 
  extends Optional<EventoInterface, 
    'id' | 'codigo' | 'status' | 'data_fim' | 'previsao_recebimento' | 'lucro' | 
    'manter_valor_manual' | 'link_localizacao' | 'local_evento' | 'cidade_evento' | 'uf_evento'
  > {}