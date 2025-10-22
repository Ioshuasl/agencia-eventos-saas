import { Optional } from 'sequelize';

/**
 * Interface para os atributos da Diária de Trabalho da Promotora.
 * Armazena os detalhes financeiros e de horário para um dia específico
 * de trabalho da promotora em um evento.
 */
export interface DiaTrabalhoPromotoraInterface {
  id: number;
  evento_promotora_id: number; // Chave estrangeira para a alocação (EventoPromotora)
  data_trabalho: Date; // A data específica do trabalho (ex: '2025-10-22')

  // Horários
  horario_entrada: Date | null;
  horario_saida: Date | null;
  horas_trabalhadas: number | null; // Pode ser um decimal (ex: 8.5)

  // Valores do dia
  cache_dia: number;
  
  descricao_gasto_extra: string | null;
  valor_gasto_extra: number;
  
  descricao_desconto: string | null;
  valor_desconto: number;
  
  readonly total_dia: number; // Campo calculado (cache + gastos - descontos)
}

/**
 * Interface para a criação da Diária de Trabalho da Promotora.
 * Define quais campos são opcionais no momento da criação.
 */
export interface DiaTrabalhoPromotoraCreationInterface 
  extends Optional<DiaTrabalhoPromotoraInterface, 
    'id' | 
    'horario_entrada' | 
    'horario_saida' |
    'horas_trabalhadas' |
    'descricao_gasto_extra' |
    'valor_gasto_extra' |
    'descricao_desconto' |
    'valor_desconto' |
    'total_dia'
  > {}