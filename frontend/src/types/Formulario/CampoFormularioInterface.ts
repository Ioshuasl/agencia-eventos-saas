import type { MomentoEnum } from '@/enum/MomentoEnum';
import { TipoCampoEnum } from '../../enum/TipoCampoEnum';

export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  label: string;
  tipo_campo: TipoCampoEnum;
  obrigatorio: boolean;
  opcoes?: string[] | null;
  momento_preenchimento?: MomentoEnum[];
}