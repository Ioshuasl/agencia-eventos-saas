import { type CampoFormularioInterface } from './CampoFormularioInterface';

export interface FormularioInterface {
  id: number;
  evento_id: number;
  titulo: string;
  descricao: string | null;
  campos?: CampoFormularioInterface[];
}