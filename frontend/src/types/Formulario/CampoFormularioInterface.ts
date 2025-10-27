import { TipoCampoEnum } from '../../enum/TipoCampoEnum';
import { type RespostaFormularioInterface } from './RespostaFormularioInterface';

export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  label: string;
  tipo_campo: TipoCampoEnum;
  obrigatorio: boolean;
  opcoes?: string[] | null;
}