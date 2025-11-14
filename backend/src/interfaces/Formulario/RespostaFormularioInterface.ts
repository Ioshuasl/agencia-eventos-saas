import { Optional } from 'sequelize';

/**
 * Interface para os atributos da Resposta de Formulário.
 * Representa a resposta dada a um campo de formulário específico
 * durante uma diária de trabalho.
 */
export interface RespostaFormularioInterface {
  id: number;
  campo_id: number; // O campo (pergunta) que está sendo respondido
  dia_trabalho_id: number; // A diária de trabalho à qual esta resposta pertence
  resposta: string;
}

/**
 * Interface para a criação da Resposta de Formulário.
 */
export interface RespostaFormularioCreationInterface 
  extends Optional<RespostaFormularioInterface, 'id'> {}