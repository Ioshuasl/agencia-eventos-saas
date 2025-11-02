import { Optional } from 'sequelize';

/**
 * Interface para os atributos de um Formulário.
 */
export interface FormularioInterface {
  id: number;
  tipo_evento_id: number; // <-- ALTERADO
  titulo: string;
  descricao: string | null;
}

/**
 * Interface para a criação de um Formulário.
 */
export interface FormularioCreationInterface 
  extends Optional<FormularioInterface, 'id' | 'descricao'> {}