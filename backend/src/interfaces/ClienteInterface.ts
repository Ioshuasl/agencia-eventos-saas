import { Optional } from 'sequelize';

export interface ClienteInterface {
  id: number;
  nome_fantasia: string;
  razao_social: string | null;
  cnpj: string;
  telefone_empresa: string;
  representante: string;
  cpf_representante: string | null;
  telefone_representante: string;
  inscricao_estadual: string | null;
  inscricao_municipal: string | null;
  saldo_residual: number;
  endereco_id: number;
}

export interface ClienteCreationInterface 
  extends Optional<ClienteInterface, 'id' | 'razao_social' | 'cpf_representante' | 'inscricao_estadual' | 'inscricao_municipal' | 'saldo_residual'> {}