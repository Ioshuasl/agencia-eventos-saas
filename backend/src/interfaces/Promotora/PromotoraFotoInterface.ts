import { Optional } from 'sequelize';
import { TipoFotoEnum } from '../../enum/TipoFotoEnum';

export interface PromotoraFotoInterface {
  id: number;
  promotora_id: number;
  url: string;
  tipo: TipoFotoEnum; // ROSTO ou CORPO
}

export interface PromotoraFotoCreationInterface extends Optional<PromotoraFotoInterface, 'id'> {}