/** Extensão de perfil administrativo ligada a `users`. */
export interface UsuarioAdminAttributes {
  id: number;
  user_id: number;
  nome: string;
  cpf: string;
  telefone: string | null;
  cargo_id: number | null;
  created_at?: Date;
  updated_at?: Date;
}
