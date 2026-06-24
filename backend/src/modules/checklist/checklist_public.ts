import type { ChecklistPorEventoItem, ChecklistPublic } from './interfaces/checklist_interface.js';
import type { ChecklistItemAttributes } from './interfaces/checklist_item_interface.js';
import { checklistRepository } from './repositories/checklist_repository.js';
import { checklistService } from './services/checklist_service.js';

export { checklistService, ChecklistService } from './services/checklist_service.js';

export type {
  ChecklistAttributes,
  ChecklistPublic,
  ChecklistPorEventoItem,
  ChecklistPorEventoResumo,
  CreateChecklistInput,
  UpdateChecklistInput,
  ListChecklistsFilters,
} from './interfaces/checklist_interface.js';

export type {
  ChecklistItemAttributes,
  CreateChecklistItemInput,
  UpdateChecklistItemInput,
} from './interfaces/checklist_item_interface.js';

/** API pública do módulo checklist para cross-module (eventos, notificações, dashboard, etc.). */
export const checklistPublic = {
  listByEventoId: (eventoId: number): Promise<ChecklistPorEventoItem[]> =>
    checklistService.listByEventoIdWithResumo(eventoId),
  findById: (id: number): Promise<ChecklistPublic> => checklistService.findById(id),
  findByIdNullable: (id: number): Promise<ChecklistPublic | null> =>
    checklistRepository.findById(id),
  findItemById: (checklistId: number, itemId: number): Promise<ChecklistItemAttributes> =>
    checklistService.findItemById(checklistId, itemId),
  listItens: (checklistId: number): Promise<ChecklistItemAttributes[]> =>
    checklistService.listItens(checklistId),
};
