import { Optional } from 'sequelize';
import { TipoChavePixEnum } from '../../enum/TipoChavePixEnum'; 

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
}

export interface PromotoraCreationInterface extends Optional<PromotoraInterface, 'id'> {}