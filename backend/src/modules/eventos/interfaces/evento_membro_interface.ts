import type { EventoMembroStatus } from '../enum/index.js';

export interface EventoMembroAttributes {
  id: number;
  evento_id: number;
  membro_id: number;
  funcao_id: number;
  valor_diaria_base: number;
  status: EventoMembroStatus;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateEventoMembroInput {
  membro_id: number;
  funcao_id: number;
  valor_diaria_base: number;
  status?: EventoMembroStatus;
}

export interface UpdateEventoMembroInput {
  membro_id?: number;
  funcao_id?: number;
  valor_diaria_base?: number;
  status?: EventoMembroStatus;
}
