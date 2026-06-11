import type { CreateEventoInput } from './interfaces/evento_interface.js';
import { eventoService } from './services/evento_service.js';

/** API pública do módulo eventos para TX-03 e demais cross-cutting. */
export const eventosPublic = {
  create: (data: CreateEventoInput) => eventoService.create(data),
  findById: (id: number) => eventoService.findById(id),
};
