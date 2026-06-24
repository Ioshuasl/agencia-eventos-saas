import { format } from 'date-fns';
import { eventosPublic } from '../../eventos/eventos_public.js';
import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import type { MovimentacaoItem } from '../../financeiro/interfaces/movimentacao_interface.js';
import { formulariosPublic } from '../../formularios/formularios_public.js';
import type { FormResponseExportRow } from '../../formularios/interfaces/form_response_interface.js';
import { EXPORT_DATASET } from '../enum/index.js';
import type { ExportCsvResult } from '../interfaces/exportacao_interface.js';
import type { ExportCsvQuerySchema } from '../schemas/exportacao_schema.js';

const UTF8_BOM = '\uFEFF';

const FORMULARIOS_HEADERS = [
  'resposta_id',
  'template_nome',
  'template_tipo',
  'evento_id',
  'diaria_id',
  'ponto_id',
  'user_id',
  'enviado_em',
  'campo_label',
  'campo_tipo',
  'valor',
] as const;

const FINANCEIRO_HEADERS = [
  'id',
  'tipo',
  'descricao',
  'valor',
  'data',
  'status',
  'evento_id',
  'evento_nome',
  'contraparte_tipo',
  'contraparte_id',
  'contraparte_nome',
] as const;

function escapeCsvCell(value: unknown): string {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowsToCsv(headers: readonly string[], rows: Record<string, unknown>[]): string {
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((header) => escapeCsvCell(row[header])).join(','));
  }
  return UTF8_BOM + lines.join('\r\n');
}

function buildFilename(dataset: string, eventoId?: number): string {
  const datePart = format(new Date(), 'yyyy-MM-dd');
  const eventoPart = eventoId != null ? `-evento-${eventoId}` : '';
  return `export-${dataset}${eventoPart}-${datePart}.csv`;
}

function mapFormularioRow(row: FormResponseExportRow): Record<string, unknown> {
  return {
    resposta_id: row.resposta_id,
    template_nome: row.template_nome,
    template_tipo: row.template_tipo,
    evento_id: row.evento_id,
    diaria_id: row.diaria_id,
    ponto_id: row.ponto_id,
    user_id: row.user_id,
    enviado_em: row.enviado_em,
    campo_label: row.campo_label,
    campo_tipo: row.campo_tipo,
    valor: row.valor,
  };
}

function mapFinanceiroRow(item: MovimentacaoItem): Record<string, unknown> {
  return {
    id: item.id,
    tipo: item.tipo,
    descricao: item.descricao,
    valor: item.valor,
    data: item.data,
    status: item.status,
    evento_id: item.evento_id,
    evento_nome: item.evento_nome,
    contraparte_tipo: item.contraparte?.tipo ?? '',
    contraparte_id: item.contraparte?.id ?? '',
    contraparte_nome: item.contraparte?.nome ?? '',
  };
}

export class ExportacaoService {
  async exportCsv(query: ExportCsvQuerySchema): Promise<ExportCsvResult> {
    if (query.evento_id != null) {
      await eventosPublic.findById(query.evento_id);
    }

    switch (query.dataset) {
      case EXPORT_DATASET.FORMULARIOS:
        return this.exportFormularios(query);
      case EXPORT_DATASET.FINANCEIRO:
        return this.exportFinanceiro(query);
      default:
        throw new Error(`Dataset de exportação não suportado: ${query.dataset as string}`);
    }
  }

  private async exportFormularios(query: ExportCsvQuerySchema): Promise<ExportCsvResult> {
    const rows = await formulariosPublic.listResponsesForExport({
      evento_id: query.evento_id,
      user_id: query.user_id,
      template_tipo: query.template_tipo,
      data_inicio: query.data_inicio,
      data_fim: query.data_fim,
    });

    return {
      filename: buildFilename(EXPORT_DATASET.FORMULARIOS, query.evento_id),
      content: rowsToCsv(FORMULARIOS_HEADERS, rows.map(mapFormularioRow)),
    };
  }

  private async exportFinanceiro(query: ExportCsvQuerySchema): Promise<ExportCsvResult> {
    const items = await financeiroPublic.listMovimentacoesForExport({
      evento_id: query.evento_id,
      data_inicio: query.data_inicio,
      data_fim: query.data_fim,
      tipo: query.tipo,
      status: query.status,
    });

    return {
      filename: buildFilename(EXPORT_DATASET.FINANCEIRO, query.evento_id),
      content: rowsToCsv(FINANCEIRO_HEADERS, items.map(mapFinanceiroRow)),
    };
  }
}

export const exportacaoService = new ExportacaoService();
