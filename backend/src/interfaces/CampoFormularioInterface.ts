import { Optional } from 'sequelize';
import { TipoCampoEnum } from '../enum/TipoCampoEnum';
import { MomentoPreenchimentoEnum } from '../enum/MomentoPreenchimentoEnum';

/**
 * Interface para os atributos de um Campo de Formulário.
 */
export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  tipo_campo: TipoCampoEnum;
  label: string;
  obrigatorio: boolean;
  momento_preenchimento: MomentoPreenchimentoEnum
}

/**
 * Interface para a criação de um Campo de Formulário.
 */
export interface CampoFormularioCreationInterface 
  extends Optional<CampoFormularioInterface, 'id' | 'obrigatorio'> {}