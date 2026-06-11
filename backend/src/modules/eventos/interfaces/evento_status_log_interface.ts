import type { EventoStatus } from '../enum/index.js';

export interface EventoStatusLogAttributes {
  id: number;
  evento_id: number;
  status: EventoStatus;
  changed_at: Date;
}
