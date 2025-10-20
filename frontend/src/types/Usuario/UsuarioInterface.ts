import type { PermissaoInterface } from "../Permissao/PermissaoInterface";

export interface UsuarioInterface {
  id: number;
  nome: string;
  cpf: string | null;
  email: string;
  username: string;
  password: string;
  permissoes: PermissaoInterface[];
}