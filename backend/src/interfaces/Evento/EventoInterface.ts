import { Optional } from 'sequelize';
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';

export interface EventoInterface {
  id: number;
  codigo: string;
  status: EventoStatusEnum;
  cliente_id: number;
  usuario_id: number;
  data: Date;
  data_inicio: Date;
  data_fim: Date | null;
  tipo_evento_id: number;
  valor: number;
  previsao_recebimento: Date | null;
  lucro: number | null;
    manter_valor_manual: boolean;

  // --- ALTERADO: Apenas o Link ---
  link_localizacao: string | null;
}

export interface EventoCreationInterface 
  extends Optional<EventoInterface, 
    'id' | 'codigo' | 'status' | 'data_fim' | 'previsao_recebimento' | 'lucro' | 
    'manter_valor_manual' | 'link_localizacao'
  > {}