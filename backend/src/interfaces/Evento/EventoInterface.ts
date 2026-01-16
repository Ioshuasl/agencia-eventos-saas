import { Optional } from 'sequelize';
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';

export interface EventoInterface {
  id: number;
  codigo: string;
  status: EventoStatusEnum;
  cliente_id: number;
  usuario_id: number | null; // Alterado para aceitar null
  data: Date;
  data_inicio: string | null; // Alterado para aceitar null
  data_fim: string | null;
  tipo_evento_id: number | null; // Alterado para aceitar null
  valor: number;
  previsao_recebimento: Date | null;
  lucro: number | null;
  manter_valor_manual: boolean;
  link_localizacao: string | null;
  local_evento: string | null;
  cidade_evento: string | null;
  uf_evento: string | null;
  observacoes: string | null;
}

// Creation Interface: Omitimos os campos que o BD gera ou que têm default, 
// mas mantemos os obrigatórios na criação manual (como cliente_id e valor).
export interface EventoCreationInterface 
  extends Optional<EventoInterface, 
    'id' | 'codigo' | 'status' | 'usuario_id' | 'data_inicio' | 'data_fim' | 
    'tipo_evento_id' | 'previsao_recebimento' | 'lucro' | 
    'manter_valor_manual' | 'link_localizacao' | 'local_evento' | 'cidade_evento' | 'uf_evento' | 'observacoes'
  > {}