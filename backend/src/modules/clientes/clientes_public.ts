import type { Transaction } from 'sequelize';
import type { ClientePublic, CreateClienteInput, UpdateClienteInput } from './interfaces/cliente_interface.js';
import type { ClienteRepresentanteAttributes } from './interfaces/cliente_representante_interface.js';
import { clienteRepresentanteService } from './services/cliente_representante_service.js';
import { clienteService } from './services/cliente_service.js';

export { clienteService, ClienteService } from './services/cliente_service.js';

export type {
  ClientePublic,
  ClientePfPublic,
  ClientePjPublic,
  CreateClienteInput,
  CreateClientePfInput,
  CreateClientePjInput,
  UpdateClienteInput,
  UpdateClientePfInput,
  UpdateClientePjInput,
  ListClientesFilters,
} from './interfaces/cliente_interface.js';
export type {
  ClienteRepresentanteAttributes,
  CreateClienteRepresentanteInput,
  UpdateClienteRepresentanteInput,
} from './interfaces/cliente_representante_interface.js';

export {
  CLIENTE_TIPO,
  CLIENTE_TIPO_VALUES,
  CLIENTE_CLASSIFICACAO,
  CLIENTE_CLASSIFICACAO_VALUES,
} from './enum/index.js';
export type { ClienteTipo, ClienteClassificacao } from './enum/index.js';

/** API pública do módulo clientes para orcamentos, INT-01 (ex-TX-03) e demais cross-module. */
export const clientesPublic = {
  findById: (id: number): Promise<ClientePublic> => clienteService.findById(id),
  findByUserId: (userId: number): Promise<ClientePublic | null> =>
    clienteService.findByUserId(userId),
  create: (data: CreateClienteInput): Promise<ClientePublic> => clienteService.create(data),
  createInTransaction: (data: CreateClienteInput, transaction: Transaction): Promise<ClientePublic> =>
    clienteService.createInTransaction(data, transaction),
  update: (id: number, data: UpdateClienteInput): Promise<ClientePublic> =>
    clienteService.update(id, data),
  updateAtivo: (id: number, ativo: boolean, transaction?: Transaction): Promise<ClientePublic> =>
    clienteService.updateAtivo(id, ativo, transaction),
  vincularContaInTransaction: (
    id: number,
    userId: number,
    transaction: Transaction,
  ): Promise<ClientePublic> => clienteService.vincularContaInTransaction(id, userId, transaction),
  list: (query: { ativo?: boolean; page?: number; limit?: number }) =>
    clienteService.list({
      page: query.page ?? 1,
      limit: query.limit ?? 50,
      ativo: query.ativo,
    }),
  findRepresentanteByUserId: (userId: number): Promise<ClienteRepresentanteAttributes | null> =>
    clienteRepresentanteService.findByUserId(userId),
};
