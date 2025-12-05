// interfaces/Promotora/PromotoraInterface.ts

import { Optional } from 'sequelize';
import { TipoChavePixEnum } from '../../enum/TipoChavePixEnum'; 
import { ManequimEnum } from '../../enum/ManequimEnum';

export interface PromotoraInterface {
  id: number;
  nome: string;
  cpf: string;
  instagram: string;
  telefone: string;
  username: string;
  senha?: string;
  possui_carro: boolean;
  possui_moto: boolean;
  tipo_chave_pix: TipoChavePixEnum;
  chave_pix: string;
  endereco_id: number;

  altura: number; // em cm (ex: 165)
  manequim: ManequimEnum;

  data_nascimento: Date;
  foto_url: string | null;
}

export interface PromotoraCreationInterface extends Optional<PromotoraInterface, 'id' | 'foto_url'> {}