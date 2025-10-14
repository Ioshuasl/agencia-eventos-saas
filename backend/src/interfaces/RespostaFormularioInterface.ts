import { Optional } from 'sequelize';

/**
 * Interface para os atributos de uma Resposta de Formulário.
 */
export interface RespostaFormularioInterface {
  id: number;
  campo_id: number;
  promotora_id: number;
  evento_id: number;
  resposta: string;
}

/**
 * Interface para a criação de uma Resposta de Formulário.
 */
export interface RespostaFormularioCreationInterface 
  extends Optional<RespostaFormularioInterface, 'id'> {}