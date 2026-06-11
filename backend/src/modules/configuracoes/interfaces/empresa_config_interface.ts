import type { EnderecoAttributes } from '../../enderecos/interfaces/endereco_interface.js';
import type { CreateEnderecoInput } from '../../enderecos/interfaces/endereco_interface.js';

export interface EmpresaConfigAttributes {
  id: number;
  razao_social: string;
  nome_fantasia: string;
  cnpj: string;
  telefone: string;
  email: string;
  endereco_id: number | null;
  logo_url: string | null;
  cor_primaria: string | null;
  cor_secundaria: string | null;
  autocadastro_cliente_ativo: boolean;
  autocadastro_fornecedor_ativo: boolean;
  autocadastro_membro_ativo: boolean;
  portal_cliente_habilitado: boolean;
  portal_fornecedor_habilitado: boolean;
  updated_at?: Date;
}

export interface EmpresaConfigPublic extends EmpresaConfigAttributes {
  endereco: EnderecoAttributes | null;
}

export interface UpdateEmpresaDadosInput {
  razao_social?: string;
  nome_fantasia?: string;
  cnpj?: string;
  telefone?: string;
  email?: string;
  endereco_id?: number | null;
  endereco?: CreateEnderecoInput;
  cor_primaria?: string | null;
  cor_secundaria?: string | null;
}

export interface AutocadastroFlags {
  autocadastro_cliente_ativo: boolean;
  autocadastro_fornecedor_ativo: boolean;
  autocadastro_membro_ativo: boolean;
}

export interface PortalFlags {
  portal_cliente_habilitado: boolean;
  portal_fornecedor_habilitado: boolean;
}

export type UpdateEmpresaConfigFlagsInput = Partial<AutocadastroFlags & PortalFlags>;

export type UpdateAutocadastroInput = Partial<AutocadastroFlags>;

export type UpdatePortaisInput = Partial<PortalFlags>;
