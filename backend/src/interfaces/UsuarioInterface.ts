import { Optional } from 'sequelize';

export interface UsuarioInterface {
  id: number;
  nome: string;
  cpf: string | null;
  email: string;
  username: string;
  senha?: string; 
  created_at: Date;
  updated_at: Date;
}

export interface UsuarioInterfaceCreationAttributes 
  extends Optional<UsuarioInterface, 'id' | 'created_at' | 'updated_at'> {}