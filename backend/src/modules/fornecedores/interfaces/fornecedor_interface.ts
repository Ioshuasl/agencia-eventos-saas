import type { EnderecoAttributes } from '../../enderecos/interfaces/endereco_interface.js';
import type { CreateEnderecoInput } from '../../enderecos/interfaces/endereco_interface.js';

export interface FornecedorAttributes {
  id: number;
  user_id: number | null;
  nome: string;
  cnpj: string;
  telefone: string | null;
  email: string | null;
  endereco_id: number | null;
  ativo: boolean;
  nota_media: number | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface FornecedorPublic extends FornecedorAttributes {
  endereco: EnderecoAttributes | null;
}

export interface CreateFornecedorInput {
  nome: string;
  cnpj: string;
  telefone?: string | null;
  email?: string | null;
  endereco_id?: number | null;
  endereco?: CreateEnderecoInput;
  ativo?: boolean;
  user_id?: number | null;
}

export interface UpdateFornecedorInput {
  nome?: string;
  cnpj?: string;
  telefone?: string | null;
  email?: string | null;
  endereco_id?: number | null;
  endereco?: CreateEnderecoInput;
  ativo?: boolean;
  user_id?: number | null;
}

export interface ListFornecedoresFilters {
  search?: string;
  ativo?: boolean;
}
