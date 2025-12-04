import { Optional } from "sequelize";
import { UnidadeTempoEnum } from "../../enum/UnidadeTempoEnum";

export interface RecorrenciaInterface {
  id: number;
  descricao: string;
  intervalo_recorrencia: number; // O "5" de "5 dias"
  unidade_tempo: UnidadeTempoEnum; // O "dias" de "5 dias"
  valor_base: number;
  data_inicio: Date;
  data_fim: Date | null;
  total_ocorrencias: number | null;
  ativa: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface RecorrenciaCreationAttributes extends Optional<RecorrenciaInterface, 'id' | 'created_at' | 'updated_at'> {}