import { Optional } from 'sequelize';

/**
 * Interface para os atributos de um Perfil de Promotora.
 */
export interface PerfilPromotoraInterface {
  id: number;
  nome: string;
}

/**
 * Interface para criação: ID é opcional.
 */
export interface PerfilPromotoraCreationInterface extends Optional<PerfilPromotoraInterface, 'id'> {}