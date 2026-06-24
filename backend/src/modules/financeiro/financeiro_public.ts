import type { Transaction } from 'sequelize';

import type { MulterMemoryFile } from '../../shared/integrations/storage/index.js';

import type { DespesaPublic } from './interfaces/despesa_interface.js';

import type { ListMovimentacoesFilters, MovimentacaoItem } from './interfaces/movimentacao_interface.js';

import type {

  CreateDespesaSchema,

  ListDespesasQuerySchema,

} from './schemas/despesa_schema.js';

import type { CreateReceitaSchema, ListReceitasQuerySchema } from './schemas/receita_schema.js';
import type { PaginatedResult } from '../../shared/utils/pagination.js';
import type { ReceitaPublic } from './interfaces/receita_interface.js';

import type { ListPagamentosMembrosQuerySchema } from './schemas/pagamento_membro_schema.js';

import type { FinanceiroEventoConsolidado } from './interfaces/financeiro_evento_interface.js';

import type {

  FinanceiroMargensAgregadas,

  FinanceiroResumoAgregado,

} from './interfaces/financeiro_grafico_interface.js';

import type {

  PagamentoMembroPublic,

  SaldoDevedorMembro,

} from './interfaces/pagamento_membro_interface.js';

import type {

  FinanceiroAlertaParcela,

  FinanceiroAlertaSaldoDevedor,

} from './interfaces/financeiro_alerta_interface.js';

import type {

  CreateNotaFiscalSchema,

  ListNotasFiscaisQuerySchema,

  UpdateNotaFiscalSchema,

} from './schemas/nota_fiscal_schema.js';

import { despesaService } from './services/despesa_service.js';

import { movimentacaoQueryService } from './services/movimentacao_query_service.js';

import { notaFiscalService } from './services/nota_fiscal_service.js';

import { financeiroEventoService } from './services/financeiro_evento_service.js';

import { financeiroGraficoService } from './services/financeiro_grafico_service.js';

import { pagamentoMembroService } from './services/pagamento_membro_service.js';

import { receitaService } from './services/receita_service.js';



export { receitaService, ReceitaService } from './services/receita_service.js';

export {

  financeiroEventoService,

  FinanceiroEventoService,

} from './services/financeiro_evento_service.js';

export {

  financeiroGraficoService,

  FinanceiroGraficoService,

} from './services/financeiro_grafico_service.js';



export type {

  ReceitaAttributes,

  ReceitaPublic,

  CreateReceitaInput,

  UpdateReceitaInput,

  ListReceitasFilters,

} from './interfaces/receita_interface.js';

export type {

  ReceitaParcelaAttributes,

  CreateReceitaParcelaInput,

  UpdateReceitaParcelaInput,

} from './interfaces/receita_parcela_interface.js';

export type {

  FinanceiroEventoConsolidado,

  FinanceiroEventoResumo,

  FinanceiroEventoTotais,

} from './interfaces/financeiro_evento_interface.js';

export type {

  FinanceiroGraficos,

  FinanceiroGraficosPeriodo,

  FinanceiroMargensAgregadas,

  FinanceiroResumoAgregado,

  CurvaCaixaPonto,

} from './interfaces/financeiro_grafico_interface.js';



export {

  RECEITA_STATUS,

  RECEITA_STATUS_VALUES,

  RECEITA_PARCELA_STATUS,

  RECEITA_PARCELA_STATUS_VALUES,

} from './enum/index.js';

export type { ReceitaStatus, ReceitaParcelaStatus } from './enum/index.js';



/** API pública do módulo financeiro para integrações cross-module (INT-01, EVT-09, dashboard). */

export const financeiroPublic = {

  createReceitaInTransaction: (data: CreateReceitaSchema, transaction: Transaction) =>

    receitaService.createInTransaction(data, transaction),

  gerarPagamentosMembrosParaEvento: (eventoId: number, transaction: Transaction) =>

    pagamentoMembroService.gerarParaEvento(eventoId, transaction),

  listMovimentacoesForExport: (filters: ListMovimentacoesFilters): Promise<MovimentacaoItem[]> =>

    movimentacaoQueryService.listAllForExport(filters),

  listNotasFiscaisByEvento: (

    eventoId: number,

    query: Omit<ListNotasFiscaisQuerySchema, 'evento_id'>,

  ) => notaFiscalService.listByEvento(eventoId, query),

  createNotaFiscalForEvento: (

    eventoId: number,

    data: Omit<CreateNotaFiscalSchema, 'evento_id'>,

  ) => notaFiscalService.createForEvento(eventoId, data),

  findNotaFiscalByIdForEvento: (notaId: number, eventoId: number) =>

    notaFiscalService.findByIdForEvento(notaId, eventoId),

  updateNotaFiscalForEvento: (notaId: number, eventoId: number, data: UpdateNotaFiscalSchema) =>

    notaFiscalService.updateForEvento(notaId, eventoId, data),

  deleteNotaFiscalForEvento: (notaId: number, eventoId: number) =>

    notaFiscalService.deleteForEvento(notaId, eventoId),

  uploadNotaFiscalArquivoForEvento: (

    notaId: number,

    eventoId: number,

    file?: MulterMemoryFile,

  ) => notaFiscalService.uploadArquivoForEvento(notaId, eventoId, file),

  createDespesa: (data: CreateDespesaSchema): Promise<DespesaPublic> => despesaService.create(data),

  listDespesas: (query: ListDespesasQuerySchema) => despesaService.list(query),

  findDespesaById: (id: number): Promise<DespesaPublic> => despesaService.findById(id),

  uploadDespesaComprovante: (id: number, file?: MulterMemoryFile): Promise<DespesaPublic> =>

    despesaService.uploadComprovante(id, file),

  listPagamentosMembros: (query: ListPagamentosMembrosQuerySchema) =>

    pagamentoMembroService.list(query),

  findPagamentoMembroById: (id: number): Promise<PagamentoMembroPublic> =>

    pagamentoMembroService.findById(id),

  getSaldoDevedorMembro: (membroId: number, eventoId?: number): Promise<SaldoDevedorMembro> =>

    pagamentoMembroService.getSaldoDevedor(membroId, eventoId),

  listParcelasAlerta: (diasAntecedencia: number): Promise<FinanceiroAlertaParcela[]> =>

    receitaService.listParcelasAlerta(diasAntecedencia),

  listSaldosDevedoresPendentes: (): Promise<FinanceiroAlertaSaldoDevedor[]> =>

    pagamentoMembroService.listSaldosDevedoresPendentes(),

  getConsolidadoPorEvento: (eventoId: number): Promise<FinanceiroEventoConsolidado> =>

    financeiroEventoService.getConsolidadoPorEvento(eventoId),

  getResumoFinanceiro: (): Promise<FinanceiroResumoAgregado> =>

    financeiroGraficoService.getResumoFinanceiro(),

  getMargensPeriodo: (

    dataInicio: string,

    dataFim: string,

  ): Promise<FinanceiroMargensAgregadas> =>

    financeiroGraficoService.getMargensPeriodo(dataInicio, dataFim),

  listReceitas: (query: ListReceitasQuerySchema): Promise<PaginatedResult<ReceitaPublic>> =>

    receitaService.list(query),

};

