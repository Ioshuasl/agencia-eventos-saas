import type { EnderecoAttributes } from '../../enderecos/interfaces/endereco_interface.js';
import type { CreateEnderecoInput } from '../../enderecos/interfaces/endereco_interface.js';
import type { ClienteClassificacao, ClienteTipo } from '../enum/index.js';

export interface ClienteAttributes {
  id: number;
  tipo: ClienteTipo;
  user_id: number | null;
  telefone: string | null;
  email: string | null;
  classificacao: ClienteClassificacao | null;
  endereco_id: number | null;
  ativo: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface ClientePfAttributes {
  cliente_id: number;
  nome: string;
  cpf: string;
}

export interface ClientePjAttributes {
  cliente_id: number;
  razao_social: string;
  nome_fantasia: string | null;
  cnpj: string;
}

export interface ClienteCommonInput {
  telefone?: string | null;
  email?: string | null;
  classificacao?: ClienteClassificacao | null;
  endereco_id?: number | null;
  endereco?: CreateEnderecoInput;
  ativo?: boolean;
  user_id?: number | null;
}

export interface CreateClientePfInput extends ClienteCommonInput {
  tipo: 'PF';
  nome: string;
  cpf: string;
}

export interface CreateClientePjInput extends ClienteCommonInput {
  tipo: 'PJ';
  razao_social: string;
  nome_fantasia?: string | null;
  cnpj: string;
}

export type CreateClienteInput = CreateClientePfInput | CreateClientePjInput;

export interface UpdateClientePfInput extends Partial<ClienteCommonInput> {
  nome?: string;
  cpf?: string;
}

export interface UpdateClientePjInput extends Partial<ClienteCommonInput> {
  razao_social?: string;
  nome_fantasia?: string | null;
  cnpj?: string;
}

export type UpdateClienteInput = UpdateClientePfInput | UpdateClientePjInput;

export type ClientePfPublic = ClienteAttributes & {
  tipo: 'PF';
  pf: ClientePfAttributes;
  endereco: EnderecoAttributes | null;
};

export type ClientePjPublic = ClienteAttributes & {
  tipo: 'PJ';
  pj: ClientePjAttributes;
  endereco: EnderecoAttributes | null;
};

export type ClientePublic = ClientePfPublic | ClientePjPublic;

export interface ListClientesFilters {
  tipo?: ClienteTipo;
  classificacao?: ClienteClassificacao;
  ativo?: boolean;
  search?: string;
}
