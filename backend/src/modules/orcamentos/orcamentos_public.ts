import type { Transaction } from 'sequelize';
import type { PaginatedResult } from '../../shared/utils/pagination.js';
import type {
  AprovarOrcamentoInput,
  AprovarOrcamentoResult,
} from './interfaces/aprovar_orcamento_interface.js';
import type {
  CreateOrcamentoInput,
  OrcamentoListItem,
  OrcamentoPublic,
  UpdateOrcamentoInput,
} from './interfaces/orcamento_interface.js';
import { orcamentoRepository } from './repositories/orcamento_repository.js';
import type { ListOrcamentosQuerySchema } from './schemas/list_orcamentos_schema.js';
import { aprovarOrcamentoService } from './services/aprovar_orcamento_service.js';
import { orcamentoService } from './services/orcamento_service.js';

export { orcamentoService, OrcamentoService } from './services/orcamento_service.js';
export { aprovarOrcamentoService, AprovarOrcamentoService } from './services/aprovar_orcamento_service.js';

export type {
  OrcamentoAttributes,
  CreateOrcamentoInput,
  UpdateOrcamentoInput,
  OrcamentoPublic,
  OrcamentoListItem,
  ListOrcamentosFilters,
} from './interfaces/orcamento_interface.js';
export type {
  OrcamentoItemAttributes,
  CreateOrcamentoItemInput,
  UpdateOrcamentoItemInput,
} from './interfaces/orcamento_item_interface.js';
export type {
  OrcamentoVersaoResumo,
  VersionarOrcamentoInput,
  VersionarOrcamentoResult,
} from './interfaces/orcamento_versao_interface.js';
export type { AprovarOrcamentoInput, AprovarOrcamentoResult } from './interfaces/aprovar_orcamento_interface.js';

export {
  ORCAMENTO_STATUS,
  ORCAMENTO_STATUS_VALUES,
} from './enum/index.js';
export type { OrcamentoStatus } from './enum/index.js';

/** API pública do módulo orcamentos para eventos, financeiro, clientes (INT-01) e demais cross-module. */
export const orcamentosPublic = {
  findById: (id: number): Promise<OrcamentoPublic> => orcamentoService.findById(id),
  findByIdNullable: (id: number, transaction?: Transaction): Promise<OrcamentoPublic | null> =>
    orcamentoRepository.findById(id, transaction),
  list: (query: ListOrcamentosQuerySchema): Promise<PaginatedResult<OrcamentoListItem>> =>
    orcamentoService.list(query),
  create: (data: CreateOrcamentoInput): Promise<OrcamentoPublic> => orcamentoService.create(data),
  update: (id: number, data: UpdateOrcamentoInput): Promise<OrcamentoPublic> =>
    orcamentoService.update(id, data),
  aprovar: (orcamentoId: number, data: AprovarOrcamentoInput): Promise<AprovarOrcamentoResult> =>
    aprovarOrcamentoService.aprovar(orcamentoId, data),
};
