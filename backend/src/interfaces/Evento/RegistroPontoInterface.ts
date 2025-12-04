import { Optional } from 'sequelize';
import { TipoRegistroEnum } from '../../enum/TipoRegistroEnum';

export interface RegistroPontoInterface {
  id: number;
  promotora_id: number;
  evento_id: number;
  hora_registro: Date;
  tipo_registro: TipoRegistroEnum;
  localizacao: string;
  foto_url: string | null; // <-- Novo campo
  data_criacao: Date;
}

export interface RegistroPontoCreationInterface 
  extends Optional<RegistroPontoInterface, 'id' | 'localizacao' | 'data_criacao' | 'foto_url'> {}