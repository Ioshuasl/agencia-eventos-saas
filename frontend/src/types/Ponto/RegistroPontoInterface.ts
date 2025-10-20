import { TipoRegistroEnum } from '../../enum/TipoRegistroEnum';

export interface RegistroPontoInterface {
  id: number;
  promotora_id: number;
  evento_id: number;
  hora_registro: string;
  tipo_registro: TipoRegistroEnum;
  localizacao: string | null;
  data_criacao: string;
}

export type RegistroPontoCreationData = Omit<RegistroPontoInterface, 'id'>;