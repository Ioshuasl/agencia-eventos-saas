import { Optional } from 'sequelize';

export interface EnderecoInterface {
  id: number;
  logradouro: string;
  numero: string;
  complemento: string | null;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
}

export interface EnderecoCreationInterface extends Optional<EnderecoInterface, 'id'> {}