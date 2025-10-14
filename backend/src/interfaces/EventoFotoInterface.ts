import { Optional } from 'sequelize';

/**
 * Interface para os atributos de uma Foto de Evento.
 */
export interface EventoFotoInterface {
  id: number;
  evento_id: number;
  url_foto: string;
  promotora_id_upload: number | null;
  data_upload: Date;
}

/**
 * Interface para a criação de uma Foto de Evento.
 */
export interface EventoFotoCreationInterface 
  extends Optional<EventoFotoInterface, 'id' | 'promotora_id_upload' | 'data_upload'> {}