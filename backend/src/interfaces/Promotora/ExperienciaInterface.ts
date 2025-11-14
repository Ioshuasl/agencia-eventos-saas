import { Optional } from 'sequelize';

/**
 * Interface para os atributos de uma Experiencia.
 */
export interface ExperienciaInterface {
  id: number;
  descricao: string;
}

/**
 * Interface para os atributos de criação de uma Experiencia,
 * onde o 'id' é opcional.
 */
export interface ExperienciaCreationInterface extends Optional<ExperienciaInterface, 'id'> {}