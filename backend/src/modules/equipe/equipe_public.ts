import type { Transaction } from 'sequelize';
import { AppError } from '../../shared/utils/app_error.js';

import type { DiariaAttributes } from './interfaces/diaria_interface.js';

import type { FuncaoAttributes } from './interfaces/funcao_interface.js';

import type { CreateMembroInput, MembroPublic } from './interfaces/membro_interface.js';

import type { PontoAttributes } from './interfaces/ponto_interface.js';

import { membroRepository } from './repositories/membro_repository.js';

import { diariaService } from './services/diaria_service.js';

import { funcaoService } from './services/funcao_service.js';

import { membroService } from './services/membro_service.js';

import { membroFotoService } from './services/membro_foto_service.js';

import { pontoService } from './services/ponto_service.js';



export { diariaService, DiariaService } from './services/diaria_service.js';

export { pontoService, PontoService } from './services/ponto_service.js';

export { membroService, MembroService } from './services/membro_service.js';

export { membroFotoService, MembroFotoService } from './services/membro_foto_service.js';

export { funcaoService, FuncaoService } from './services/funcao_service.js';



export type {

  DiariaAttributes,

  CreateDiariaInput,

  UpdateDiariaInput,

  ListDiariasFilters,

} from './interfaces/diaria_interface.js';

export type { PontoAttributes } from './interfaces/ponto_interface.js';

export type {

  MembroPublic,

  MembroAttributes,

  CreateMembroInput,

  UpdateMembroInput,

  ListMembrosFilters,

} from './interfaces/membro_interface.js';

export type {
  CadastroMembroFotoFiles,
  MembroFotoAttributes,
} from './interfaces/membro_foto_interface.js';

export type {

  FuncaoAttributes,

  CreateFuncaoInput,

  UpdateFuncaoInput,

  ListFuncoesFilters,

} from './interfaces/funcao_interface.js';



export {

  DIARIA_TIPO_PAGAMENTO,

  DIARIA_TIPO_PAGAMENTO_VALUES,

  PONTO_STATUS_VALIDACAO,

  PONTO_STATUS_VALIDACAO_VALUES,

  PONTO_TIPO,

  PONTO_TIPO_VALUES,

} from './enum/index.js';

export type {

  DiariaTipoPagamento,

  PontoStatusValidacao,

  PontoTipo,

} from './enum/index.js';



/** API pública do módulo equipe para cross-module (formulários, eventos, dashboard, financeiro, etc.). */

export const equipePublic = {

  listDiariasByEventoId: (eventoId: number): Promise<DiariaAttributes[]> =>

    diariaService.listByEventoId(eventoId),

  listPontosByDiariaId: (diariaId: number): Promise<PontoAttributes[]> =>

    pontoService.listByDiariaId(diariaId),

  findDiariaById: (id: number): Promise<DiariaAttributes> => diariaService.findById(id),

  findMembroById: (id: number): Promise<MembroPublic> => membroService.findById(id),

  findMembroByIdNullable: (id: number): Promise<MembroPublic | null> =>

    membroRepository.findById(id),

  createMembro: (data: CreateMembroInput): Promise<MembroPublic> => membroService.create(data),

  createMembroInTransaction: (
    data: CreateMembroInput,
    transaction: Transaction,
  ): Promise<MembroPublic> => membroService.createInTransaction(data, transaction),

  updateMembroAtivo: (
    id: number,
    ativo: boolean,
    transaction?: Transaction,
  ): Promise<MembroPublic> => membroService.updateAtivo(id, ativo, transaction),

  vincularContaMembroInTransaction: (
    id: number,
    userId: number,
    transaction: Transaction,
  ): Promise<MembroPublic> => membroService.vincularContaInTransaction(id, userId, transaction),

  listMembros: (query: { ativo?: boolean; page?: number; limit?: number }) =>
    membroService.list({
      page: query.page ?? 1,
      limit: query.limit ?? 50,
      ativo: query.ativo,
    }),

  findFuncaoById: (id: number): Promise<FuncaoAttributes> => funcaoService.findById(id),

  isPromotoraFuncao: (funcaoPadraoId: number | null | undefined): Promise<boolean> =>
    membroFotoService.isPromotoraFuncao(funcaoPadraoId),

  assertMinCadastroFotos: (files: Parameters<typeof membroFotoService.assertMinCadastroFiles>[0]): void =>
    membroFotoService.assertMinCadastroFiles(files),

  saveCadastroFotos: (
    membroId: number,
    files: Parameters<typeof membroFotoService.saveCadastroFotos>[1],
  ) => membroFotoService.saveCadastroFotos(membroId, files),

  assertFotosPromotoraComplete: (membroId: number): Promise<void> =>
    membroFotoService.assertFotosPromotoraComplete(membroId),

  /**

   * Valida que o ponto existe e pertence à diária informada (RF029 / EQU-05).

   */

  assertPontoForResponse: async (pontoId: number, diariaId: number): Promise<PontoAttributes> => {

    const ponto = await pontoService.findById(pontoId);

    if (ponto.diaria_id !== diariaId) {

      throw new AppError(400, 'Ponto não pertence à diária informada');

    }

    return ponto;

  },

};


