import type { UserPublic } from './user_interface.js';

/** Extensão de perfil administrativo ligada a `users`. */
export interface UsuarioAdminAttributes {
  id: number;
  user_id: number;
  nome: string;
  cpf: string;
  telefone: string | null;
  cargo_id: number | null;
  endereco_id: number | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface UsuarioAdminCargoSummary {
  id: number;
  nome: string;
}

/** Resposta HTTP — inclui resumo do usuário e cargo. */
export interface UsuarioAdminPublic {
  id: number;
  user_id: number;
  nome: string;
  cpf: string;
  telefone: string | null;
  cargo_id: number | null;
  endereco_id: number | null;
  created_at?: Date;
  updated_at?: Date;
  user: UserPublic;
  cargo: UsuarioAdminCargoSummary | null;
}

export interface CreateUsuarioAdminInput {
  user_id?: number;
  email?: string;
  username?: string | null;
  senha?: string;
  nome: string;
  cpf: string;
  telefone?: string | null;
  cargo_id?: number | null;
  endereco_id?: number | null;
}

export interface UpdateUsuarioAdminInput {
  email?: string;
  username?: string | null;
  senha?: string;
  nome?: string;
  cpf?: string;
  telefone?: string | null;
  cargo_id?: number | null;
  endereco_id?: number | null;
  ativo?: boolean;
}

export interface ListUsuariosAdminFilters {
  search?: string;
  cargo_id?: number;
  ativo?: boolean;
}
