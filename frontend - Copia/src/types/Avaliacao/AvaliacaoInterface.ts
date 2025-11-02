import { AvaliacaoEntidadeEnum } from '../../enum/AvaliacaoEntidadeEnum';

export interface AvaliacaoInterface {
  id: number;
  entidade_tipo: AvaliacaoEntidadeEnum;
  entidade_id: number;
  nota: number;
  comentario: string | null;
  data_avaliacao: string;
}