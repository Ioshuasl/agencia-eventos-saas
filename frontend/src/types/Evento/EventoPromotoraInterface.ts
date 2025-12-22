import type { AjusteDiariaInterface } from "../AjusteDiaria/AjusteDiariaInterface";
import type { RespostaFormularioInterface } from "../Formulario/RespostaFormularioInterface";

export interface EventoPromotoraInterface {
  id: number;
  evento_id: number;
  promotora_id: number;
  cache: number | null;
  gastos_extras: number;
  descontos: number;
  fotos: string | null;
  relatorio: string | null;
  valor_pago: number;
  data_pagamento: string | null;
  uniforme_id: number | null; // <-- ADICIONADO
}

export interface DiaTrabalhoPromotoraInterface {
  id: number;
  evento_promotora_id: number; // ID da alocação (EventoPromotora)
  data_trabalho: string; // Data no formato ISO (ex: "2025-11-04T00:00:00.000Z")
  cache_dia: number;
  
  // Campos controlados pelo 'RegistroPontoController'
  horario_entrada: string | null; // Data/Hora no formato ISO
  horario_saida: string | null; // Data/Hora no formato ISO
  horas_trabalhadas: number | null;
  
  // Associações que podem vir do backend (ex: 'findEventoById')
  
  /**
   * Respostas de formulário associadas a esta diária.
   *
   */
  respostas_formulario?: RespostaFormularioInterface[];
  
  /**
   * Ajustes (gastos/descontos) associados a esta diária.
   *
   */
  ajustes?: AjusteDiariaInterface[];
}