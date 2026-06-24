import type { Transaction } from 'sequelize';
import { EVENTO_STATUS } from './enum/index.js';
import type { CreateEventoInput, EventoListItem, EventoPublic } from './interfaces/evento_interface.js';
import type { EventoMembroAttributes } from './interfaces/evento_membro_interface.js';
import { eventoRepository } from './repositories/evento_repository.js';
import { eventoBudgetService } from './services/evento_budget_service.js';
import {
  eventoFornecedorService,
  type EventoFornecedorParticipacaoResumo,
} from './services/evento_fornecedor_service.js';
import { eventoMembroService } from './services/evento_membro_service.js';
import { eventoService } from './services/evento_service.js';

export { eventoService, EventoService } from './services/evento_service.js';
export { eventoMembroService, EventoMembroService } from './services/evento_membro_service.js';

export type {
  EventoAttributes,
  CreateEventoInput,
  UpdateEventoInput,
  EventoPublic,
  EventoListItem,
  ListEventosFilters,
} from './interfaces/evento_interface.js';
export type {
  EventoMembroAttributes,
  CreateEventoMembroInput,
  UpdateEventoMembroInput,
} from './interfaces/evento_membro_interface.js';
export type { EventoFornecedorAttributes } from './interfaces/evento_fornecedor_interface.js';
export type { EventoFornecedorParticipacaoResumo } from './services/evento_fornecedor_service.js';

export {
  EVENTO_STATUS,
  EVENTO_STATUS_VALUES,
  EVENTO_DURACAO_TIPO,
  EVENTO_DURACAO_TIPO_VALUES,
  EVENTO_CRONOGRAMA_ETAPA_STATUS,
  EVENTO_CRONOGRAMA_ETAPA_STATUS_VALUES,
  EVENTO_MEMBRO_STATUS,
  EVENTO_MEMBRO_STATUS_VALUES,
} from './enum/index.js';
export type {
  EventoStatus,
  EventoDuracaoTipo,
  EventoCronogramaEtapaStatus,
  EventoMembroStatus,
} from './enum/index.js';

/** API pública do módulo eventos para TX-03, orçamentos, dashboard, financeiro, clientes e demais cross-module. */
export const eventosPublic = {
  create: (data: CreateEventoInput): Promise<EventoPublic> => eventoService.create(data),
  findById: (id: number): Promise<EventoPublic> => eventoService.findById(id),
  findByIdNullable: (id: number, transaction?: Transaction): Promise<EventoPublic | null> =>
    eventoRepository.findById(id, transaction),
  getBudgetResumo: (eventoId: number) => eventoBudgetService.getResumo(eventoId),
  assertNoActiveEventoForOrcamento: (orcamentoId: number) =>
    eventoService.assertNoActiveEventoForOrcamento(orcamentoId),
  createInTransaction: (data: CreateEventoInput, transaction: Transaction) =>
    eventoService.createInTransaction(data, transaction),
  assertFornecedorInEvento: (fornecedorId: number, eventoId: number) =>
    eventoFornecedorService.assertFornecedorInEvento(fornecedorId, eventoId),
  listParticipacoesByFornecedorId: (fornecedorId: number): Promise<EventoFornecedorParticipacaoResumo[]> =>
    eventoFornecedorService.listByFornecedorId(fornecedorId),
  listParticipacoesByFornecedorIdPaginated: (
    fornecedorId: number,
    offset: number,
    limit: number,
  ): Promise<{ rows: EventoFornecedorParticipacaoResumo[]; count: number }> =>
    eventoFornecedorService.listByFornecedorIdPaginated(fornecedorId, offset, limit),
  getParticipacaoByFornecedorAndEvento: (fornecedorId: number, eventoId: number) =>
    eventoFornecedorService.getParticipacaoByFornecedorAndEvento(fornecedorId, eventoId),
  listEmAndamento: (limit?: number): Promise<EventoListItem[]> =>
    eventoService.listEmAndamento(limit),
  listAtivos: (limit?: number): Promise<EventoListItem[]> => eventoService.listAtivos(limit),
  countByStatus: (
    dataInicio?: string,
    dataFim?: string,
  ): Promise<Record<(typeof EVENTO_STATUS)[keyof typeof EVENTO_STATUS], number>> =>
    eventoService.countByStatus(dataInicio, dataFim),
  countByMonth: (dataInicio: string, dataFim: string): Promise<Map<string, number>> =>
    eventoService.countByMonth(dataInicio, dataFim),
  listByClienteId: (
    clienteId: number,
    offset: number,
    limit: number,
  ): Promise<{ rows: EventoListItem[]; count: number }> =>
    eventoRepository.findAndCountAll({ cliente_id: clienteId }, offset, limit),
  listMembrosByEventoId: (eventoId: number): Promise<EventoMembroAttributes[]> =>
    eventoMembroService.list(eventoId),
  findEventoMembroByIdOnly: (id: number): Promise<EventoMembroAttributes> =>
    eventoMembroService.findByIdOnly(id),
};
