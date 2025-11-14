import { Optional } from 'sequelize';
import { TipoRegistroEnum } from '../../enum/TipoRegistroEnum';

/**
 * Interface para os atributos de um Registro de Ponto.
 */
export interface RegistroPontoInterface {
  id: number;
  promotora_id: number;
  evento_id: number;
  hora_registro: Date;
  tipo_registro: TipoRegistroEnum;
  localizacao: string;
  data_criacao: Date;
}

/**
 * Interface para a criação de um Registro de Ponto.
 */
export interface RegistroPontoCreationInterface 
  extends Optional<RegistroPontoInterface, 'id' | 'localizacao' | 'data_criacao'> {}