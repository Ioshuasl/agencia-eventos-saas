import { AppError } from '../../../shared/utils/app_error.js';
import { parsePagination } from '../../../shared/utils/pagination.js';
import { equipePublic } from '../../equipe/equipe_public.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import type {
  MovimentacaoItem,
  MovimentacaoTotais,
} from '../../financeiro/interfaces/movimentacao_interface.js';
import type { FormResponseExportRow } from '../../formularios/interfaces/form_response_interface.js';
import { formulariosPublic } from '../../formularios/formularios_public.js';
import { RELATORIO_DOMINIO } from '../enum/index.js';
import type {
  RelatorioFiltros,
  RelatorioFormularioItem,
  RelatorioFormularioResumo,
  RelatorioOperacionalItem,
  RelatorioOperacionalResumo,
  RelatorioPaginacao,
  RelatorioQueryResponse,
} from '../interfaces/relatorio_interface.js';
import type { RelatorioQuerySchema } from '../schemas/relatorio_schema.js';

function paginateInMemory<T>(items: T[], page: number, limit: number): RelatorioPaginacao<T> {
  const total = items.length;
  const offset = (page - 1) * limit;
  return {
    page,
    limit,
    total,
    items: items.slice(offset, offset + limit),
  };
}

function buildFiltros(query: RelatorioQuerySchema, page: number, limit: number): RelatorioFiltros {
  return {
    dominio: query.dominio!,
    evento_id: query.evento_id,
    user_id: query.user_id,
    data_inicio: query.data_inicio,
    data_fim: query.data_fim,
    template_tipo: query.template_tipo,
    tipo: query.tipo,
    status: query.status,
    page,
    limit,
  };
}

function groupFormularioRows(rows: FormResponseExportRow[]): RelatorioFormularioItem[] {
  const grouped = new Map<number, RelatorioFormularioItem>();

  for (const row of rows) {
    const existing = grouped.get(row.resposta_id);
    if (existing) {
      existing.campos_preenchidos += 1;
      continue;
    }

    grouped.set(row.resposta_id, {
      resposta_id: row.resposta_id,
      template_nome: row.template_nome,
      template_tipo: row.template_tipo,
      evento_id: row.evento_id,
      diaria_id: row.diaria_id,
      ponto_id: row.ponto_id,
      user_id: row.user_id,
      enviado_em: row.enviado_em,
      campos_preenchidos: 1,
    });
  }

  return [...grouped.values()].sort((a, b) => b.enviado_em.localeCompare(a.enviado_em));
}

function buildFormularioResumo(
  items: RelatorioFormularioItem[],
  totalCampos: number,
): RelatorioFormularioResumo {
  const porTemplateTipo: Record<string, number> = {};
  const membros = new Set<number>();

  for (const item of items) {
    porTemplateTipo[item.template_tipo] = (porTemplateTipo[item.template_tipo] ?? 0) + 1;
    membros.add(item.user_id);
  }

  return {
    total_respostas: items.length,
    total_campos: totalCampos,
    membros_distintos: membros.size,
    por_template_tipo: porTemplateTipo,
  };
}

function computeFinanceiroTotais(items: MovimentacaoItem[]): MovimentacaoTotais {
  return items.reduce(
    (acc, item) => {
      if (item.tipo === 'receber') {
        acc.receber += item.valor;
      } else {
        acc.pagar += item.valor;
      }
      acc.saldo = acc.receber - acc.pagar;
      return acc;
    },
    { receber: 0, pagar: 0, saldo: 0 },
  );
}

export class RelatorioQueryService {
  async query(query: RelatorioQuerySchema): Promise<RelatorioQueryResponse> {
    if (query.evento_id != null) {
      await eventosPublic.findById(query.evento_id);
    }

    const pagination = parsePagination(query);
    const dominio = query.dominio!;

    switch (dominio) {
      case RELATORIO_DOMINIO.FORMULARIOS:
        return this.queryFormularios(query, pagination.page, pagination.limit);
      case RELATORIO_DOMINIO.FINANCEIRO:
        return this.queryFinanceiro(query, pagination.page, pagination.limit);
      case RELATORIO_DOMINIO.OPERACIONAL:
        return this.queryOperacional(query, pagination.page, pagination.limit);
      default:
        throw new AppError(400, `Domínio de relatório não suportado: ${dominio as string}`);
    }
  }

  private async queryFormularios(
    query: RelatorioQuerySchema,
    page: number,
    limit: number,
  ): Promise<RelatorioQueryResponse> {
    const rows = await formulariosPublic.listResponsesForExport({
      evento_id: query.evento_id,
      user_id: query.user_id,
      template_tipo: query.template_tipo,
      data_inicio: query.data_inicio,
      data_fim: query.data_fim,
    });

    const items = groupFormularioRows(rows);

    return {
      dominio: RELATORIO_DOMINIO.FORMULARIOS,
      filtros: buildFiltros(query, page, limit),
      resumo: buildFormularioResumo(items, rows.length),
      dados: paginateInMemory(items, page, limit),
    };
  }

  private async queryFinanceiro(
    query: RelatorioQuerySchema,
    page: number,
    limit: number,
  ): Promise<RelatorioQueryResponse> {
    const items = await financeiroPublic.listMovimentacoesForExport({
      evento_id: query.evento_id,
      data_inicio: query.data_inicio,
      data_fim: query.data_fim,
      tipo: query.tipo,
      status: query.status,
    });

    const porStatus: Record<string, number> = {};
    for (const item of items) {
      porStatus[item.status] = (porStatus[item.status] ?? 0) + 1;
    }

    return {
      dominio: RELATORIO_DOMINIO.FINANCEIRO,
      filtros: buildFiltros(query, page, limit),
      resumo: {
        total_movimentacoes: items.length,
        totais: computeFinanceiroTotais(items),
        por_status: porStatus,
      },
      dados: paginateInMemory(items, page, limit),
    };
  }

  private async queryOperacional(
    query: RelatorioQuerySchema,
    page: number,
    limit: number,
  ): Promise<RelatorioQueryResponse> {
    const responseRows = await formulariosPublic.listResponsesForExport({
      evento_id: query.evento_id,
      user_id: query.user_id,
      template_tipo: query.template_tipo,
      data_inicio: query.data_inicio,
      data_fim: query.data_fim,
    });

    const respostasPorDiaria = new Map<number, number>();
    for (const row of responseRows) {
      if (row.diaria_id == null) continue;
      respostasPorDiaria.set(row.diaria_id, (respostasPorDiaria.get(row.diaria_id) ?? 0) + 1);
    }

    let operacionalItems: RelatorioOperacionalItem[] = [];

    if (query.evento_id != null) {
      const diarias = await equipePublic.listDiariasByEventoId(query.evento_id);
      operacionalItems = diarias.map((diaria) => ({
        diaria_id: diaria.id,
        evento_id: query.evento_id!,
        data: diaria.data,
        respostas: respostasPorDiaria.get(diaria.id) ?? 0,
      }));
    } else {
      operacionalItems = [...respostasPorDiaria.entries()].map(([diariaId, respostas]) => ({
        diaria_id: diariaId,
        evento_id: responseRows.find((row) => row.diaria_id === diariaId)?.evento_id ?? 0,
        data: '',
        respostas,
      }));
    }

    operacionalItems.sort((a, b) => {
      if (a.data && b.data) return b.data.localeCompare(a.data);
      return b.respostas - a.respostas;
    });

    const resumo: RelatorioOperacionalResumo = {
      evento_id: query.evento_id ?? null,
      total_diarias: operacionalItems.length,
      total_respostas: groupFormularioRows(responseRows).length,
      diarias_com_resposta: operacionalItems.filter((item) => item.respostas > 0).length,
    };

    return {
      dominio: RELATORIO_DOMINIO.OPERACIONAL,
      filtros: buildFiltros(query, page, limit),
      resumo,
      dados: paginateInMemory(operacionalItems, page, limit),
    };
  }
}

export const relatorioQueryService = new RelatorioQueryService();
