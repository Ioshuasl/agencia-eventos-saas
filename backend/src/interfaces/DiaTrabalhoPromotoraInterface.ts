import { Optional } from 'sequelize';

export interface DiaTrabalhoPromotoraInterface {
  id: number;
  evento_promotora_id: number;
  data_trabalho: Date;
  horario_entrada: Date | null;
  horario_saida: Date | null;
  horas_trabalhadas: number | null;
  cache_dia: number;
  teve_intervalo: boolean | null;
  horario_inicio_intervalo: Date | null;
  horario_fim_intervalo: Date | null;
}
export interface DiaTrabalhoPromotoraCreationInterface 
  extends Optional<DiaTrabalhoPromotoraInterface, 
    'id' | 
    'horario_entrada' | 
    'horario_saida' |
    'horas_trabalhadas'
  > {}