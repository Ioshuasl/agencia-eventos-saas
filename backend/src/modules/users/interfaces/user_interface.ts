import type { UserTipo } from '../enum/index.js';

/** Atributos persistentes da tabela `users`. */
export interface UserAttributes {
  id: number;
  email: string;
  username: string | null;
  senha_hash: string | null;
  tipo: UserTipo;
  ativo: boolean;
  created_at?: Date;
  updated_at?: Date;
}

/** Resposta HTTP — nunca expõe `senha_hash`. */
export interface UserPublic {
  id: number;
  email: string;
  username: string | null;
  tipo: UserTipo;
  ativo: boolean;
  created_at?: Date;
  updated_at?: Date;
}

/** Resposta de `GET /api/users/me` — perfil do usuário autenticado. */
export interface UserMeResponse extends UserPublic {
  permissions: string[];
}

export interface CreateUserInput {
  email: string;
  username?: string | null;
  senha: string;
  tipo: UserTipo;
  ativo?: boolean;
}

export interface UpdateUserInput {
  email?: string;
  username?: string | null;
  senha?: string;
  tipo?: UserTipo;
  ativo?: boolean;
}

export interface ListUsersFilters {
  tipo?: UserTipo;
  ativo?: boolean;
  search?: string;
}
