import type { DiariaTipoPagamento } from '../enum/diaria_tipo_pagamento_enum.js';

export interface DiariaAttributes {
  id: number;
  evento_membro_id: number;
  data: string;
  hora_inicio: string;
  hora_fim: string;
  hora_intervalo_inicio: string | null;
  hora_intervalo_fim: string | null;
  valor: number;
  tipo_pagamento: DiariaTipoPagamento;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateDiariaInput {
  evento_membro_id: number;
  data: string;
  hora_inicio: string;
  hora_fim: string;
  hora_intervalo_inicio?: string | null;
  hora_intervalo_fim?: string | null;
  valor: number;
  tipo_pagamento: DiariaTipoPagamento;
}

export interface UpdateDiariaInput {
  evento_membro_id?: number;
  data?: string;
  hora_inicio?: string;
  hora_fim?: string;
  hora_intervalo_inicio?: string | null;
  hora_intervalo_fim?: string | null;
  valor?: number;
  tipo_pagamento?: DiariaTipoPagamento;
}

export interface ListDiariasFilters {
  evento_membro_id?: number;
  membro_id?: number;
  data?: string;
}

export interface AgendaMembroFilters {
  data_inicio?: string;
  data_fim?: string;
}
