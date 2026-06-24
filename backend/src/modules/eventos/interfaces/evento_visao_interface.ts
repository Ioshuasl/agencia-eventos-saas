import type { ChecklistItemAttributes } from '../../checklist/checklist_public.js';
import type { DiariaAttributes } from '../../equipe/equipe_public.js';
import type { FinanceiroEventoConsolidado } from '../../financeiro/interfaces/financeiro_evento_interface.js';
import type { FormResponseListItem } from '../../formularios/interfaces/form_response_interface.js';
import type { EventoPublic } from './evento_interface.js';

export interface EventoVisaoChecklistResumo {
  total_itens: number;
  concluidos: number;
  pendentes: number;
}

export interface EventoVisaoChecklist {
  id: number;
  evento_id: number;
  nome: string;
  resumo: EventoVisaoChecklistResumo;
  itens: ChecklistItemAttributes[];
}

export interface EventoVisaoFormularios {
  total: number;
  respostas: FormResponseListItem[];
}

export interface EventoVisaoOperacionalResponse {
  evento: EventoPublic;
  diarias: DiariaAttributes[];
  checklists: EventoVisaoChecklist[];
  formularios: EventoVisaoFormularios;
  financeiro: FinanceiroEventoConsolidado;
}
