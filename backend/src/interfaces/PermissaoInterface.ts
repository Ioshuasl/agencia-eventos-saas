import { Optional } from 'sequelize';

// Interface para os atributos de uma Permissão
export interface PermissaoInterface {
  id: number;
  acao: string;
  descricao: string | null;
}

// Interface para a criação de uma Permissão, onde o 'id' é opcional
export interface PermissaoUsuarioCreationAttributes extends Optional<PermissaoInterface, 'id'> {}