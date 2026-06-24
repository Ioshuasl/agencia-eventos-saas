import type { FormularioPendenteItem } from '../../formularios/interfaces/form_response_interface.js';
import type { PontoTipo } from '../enum/ponto_tipo_enum.js';

export type AppOperacionalDiariaStatus = 'completo' | 'pendente' | 'inconsistente';
import type { DiariaAttributes } from './diaria_interface.js';
import type { PontoAttributes } from './ponto_interface.js';

export interface AppOperacionalAgenda {
  membro_id: number;
  data_inicio: string;
  data_fim: string;
  diarias: DiariaAttributes[];
}

export interface AppOperacionalDiariaAtiva {
  diaria: DiariaAttributes;
  evento_id: number;
  pontos: PontoAttributes[];
  status: AppOperacionalDiariaStatus;
  proximo_ponto_tipo: PontoTipo | null;
}

export interface AppOperacionalDashboardResponse {
  membro_id: number;
  data_referencia: string;
  agenda: AppOperacionalAgenda;
  diaria_ativa: AppOperacionalDiariaAtiva | null;
  formularios_pendentes: FormularioPendenteItem[];
}
