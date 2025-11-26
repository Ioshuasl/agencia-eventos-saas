import type { PermissaoInterface } from "../Permissao/PermissaoInterface";

export interface UsuarioInterface {
  id: number;
  nome: string;
  cpf: string | null;
  email: string;
  username: string;
  password?: string; 
  numero_telefone: string | null;
  permissoes: PermissaoInterface[];
  
  configuracao_notificacoes?: Record<string, boolean>;
}