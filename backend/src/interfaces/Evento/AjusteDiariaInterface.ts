import { Optional } from 'sequelize';
import { AjusteDiariaTipoEnum } from '../../enum/AjusteDiariaTipoEnum';

export interface AjusteDiariaInterface {
  id: number;
  dia_trabalho_id: number;
  tipo: AjusteDiariaTipoEnum;
  descricao: string;
  valor: number;
  comprovante_url: string | null; // <-- Novo campo
}

export interface AjusteDiariaCreationInterface 
  extends Optional<AjusteDiariaInterface, 'id' | 'comprovante_url'> {}