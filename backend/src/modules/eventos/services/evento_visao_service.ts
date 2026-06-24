import { checklistPublic } from '../../checklist/checklist_public.js';
import { equipePublic } from '../../equipe/equipe_public.js';
import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import { formulariosPublic } from '../../formularios/formularios_public.js';
import type { EventoVisaoOperacionalResponse } from '../interfaces/evento_visao_interface.js';
import { eventoService } from './evento_service.js';

export class EventoVisaoService {
  async getVisaoOperacional(eventoId: number): Promise<EventoVisaoOperacionalResponse> {
    const evento = await eventoService.findById(eventoId);

    const [diarias, checklists, formularios, financeiro] = await Promise.all([
      equipePublic.listDiariasByEventoId(eventoId),
      checklistPublic.listByEventoId(eventoId),
      formulariosPublic.listResponsesByEventoId(eventoId),
      financeiroPublic.getConsolidadoPorEvento(eventoId),
    ]);

    return {
      evento,
      diarias,
      checklists,
      formularios,
      financeiro,
    };
  }
}

export const eventoVisaoService = new EventoVisaoService();
