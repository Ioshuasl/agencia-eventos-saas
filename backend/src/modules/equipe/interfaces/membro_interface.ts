import type { EnderecoAttributes } from '../../enderecos/interfaces/endereco_interface.js';
import type { CreateEnderecoInput } from '../../enderecos/interfaces/endereco_interface.js';
import type { MembroAttributes } from '../../users/interfaces/membro_interface.js';
import type { MembroTipo, PixTipo } from '../../users/users_public.js';
import type { FuncaoAttributes } from './funcao_interface.js';
import type { MembroTagAttributes } from './membro_tag_interface.js';

export type { MembroAttributes };

export interface MembroPublic extends MembroAttributes {
  endereco: EnderecoAttributes | null;
  funcao_padrao: Pick<FuncaoAttributes, 'id' | 'nome'> | null;
  tags: MembroTagAttributes[];
}

export interface MembroDadosBancariosInput {
  pix_chave?: string | null;
  pix_tipo?: PixTipo | null;
  banco?: string | null;
  agencia?: string | null;
  conta?: string | null;
}

export interface CreateMembroInput extends MembroDadosBancariosInput {
  nome: string;
  cpf: string;
  telefone?: string | null;
  tipo: MembroTipo;
  funcao_padrao_id?: number | null;
  observacoes?: string | null;
  endereco_id?: number | null;
  endereco?: CreateEnderecoInput;
  ativo?: boolean;
  user_id?: number | null;
}

export interface UpdateMembroInput extends MembroDadosBancariosInput {
  nome?: string;
  cpf?: string;
  telefone?: string | null;
  tipo?: MembroTipo;
  funcao_padrao_id?: number | null;
  observacoes?: string | null;
  endereco_id?: number | null;
  endereco?: CreateEnderecoInput;
  ativo?: boolean;
  user_id?: number | null;
}

export interface ListMembrosFilters {
  search?: string;
  ativo?: boolean;
  tipo?: MembroTipo;
  funcao_padrao_id?: number;
}
