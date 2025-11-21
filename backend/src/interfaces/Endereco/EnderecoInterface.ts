import { Optional } from 'sequelize';

export interface EnderecoInterface {
  id: number;
  logradouro: string | null;
  numero: string | null;    
  complemento: string | null;
  bairro: string | null;    
  cidade: string;
  estado: string;
  cep: string | null;       
}

export interface EnderecoCreationInterface extends Optional<EnderecoInterface, 'id'> {}