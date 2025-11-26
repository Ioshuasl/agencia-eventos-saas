import { Optional } from 'sequelize';

export interface UsuarioInterface {
  id: number;
  nome: string;
  cpf: string | null;
  email: string;
  username: string;
  senha?: string; 
  numero_telefone: string | null;
  configuracao_notificacoes?: Record<string, boolean>; // Ex: { "financeiro_diario": true }
  
  created_at: Date;
  updated_at: Date;
}

export interface UsuarioInterfaceCreationAttributes 
  extends Optional<UsuarioInterface, 'id' | 'created_at' | 'updated_at' | 'configuracao_notificacoes'> {}