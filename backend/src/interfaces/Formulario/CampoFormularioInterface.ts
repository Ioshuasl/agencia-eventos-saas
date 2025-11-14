import { Optional } from 'sequelize';
import { TipoCampoEnum } from '../../enum/TipoCampoEnum';
import { MomentoEnum } from '../../enum/MomentoEnum';

/**
 * Interface para os atributos de um Campo de Formulário.
 */
export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  tipo_campo: TipoCampoEnum;
  label: string;
  obrigatorio: boolean;
  momento_preenchimento: MomentoEnum[]; // <-- ALTERADO de MomentoPreenchimentoEnum para MomentoEnum[]
}

/**
 * Interface para a criação de um Campo de Formulário.
 */
export interface CampoFormularioCreationInterface 
  // Adicionamos 'momento_preenchimento' aos campos opcionais na criação,
  // pois ele terá um valor padrão no modelo.
  extends Optional<CampoFormularioInterface, 'id' | 'obrigatorio' | 'momento_preenchimento'> {}
