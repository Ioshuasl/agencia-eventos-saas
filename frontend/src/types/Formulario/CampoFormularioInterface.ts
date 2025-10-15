import { TipoCampoEnum } from '../../enum/TipoCampoEnum';
import { type RespostaFormularioInterface } from './RespostaFormularioInterface';

export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  tipo_campo: TipoCampoEnum;
  label: string;
  obrigatorio: boolean;
  respostas?: RespostaFormularioInterface[];
}