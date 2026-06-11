import type { UserTipo } from '../enum/index.js';

export interface LoginResult {
  token: string;
  user: AuthUserSummary;
}

export interface AuthUserSummary {
  id: number;
  email: string;
  username: string | null;
  tipo: UserTipo;
  permissions: string[];
}

export interface UserAuthRecord {
  id: number;
  email: string;
  username: string | null;
  senha_hash: string | null;
  tipo: UserTipo;
  ativo: boolean;
}
