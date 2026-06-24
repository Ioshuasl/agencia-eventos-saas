import { format } from 'date-fns';
import type { MovimentacaoItem } from '../../financeiro/interfaces/movimentacao_interface.js';
import { htmlToPdf } from '../../../shared/integrations/pdf/pdf_service.js';
import { RELATORIO_DOMINIO } from '../enum/index.js';
import type {
  RelatorioFormularioItem,
  RelatorioFormularioResumo,
  RelatorioFinanceiroResumo,
  RelatorioOperacionalItem,
  RelatorioOperacionalResumo,
  RelatorioQueryResponse,
} from '../interfaces/relatorio_interface.js';
import type { PdfRelatorioResult } from '../interfaces/pdf_relatorio_interface.js';
import type { PdfRelatorioBodySchema } from '../schemas/pdf_relatorio_schema.js';
import { relatorioQueryService } from './relatorio_query_service.js';

const PDF_MAX_ITEMS = 500;

const DEFAULT_TITULOS: Record<string, string> = {
  [RELATORIO_DOMINIO.FORMULARIOS]: 'Relatório de Formulários',
  [RELATORIO_DOMINIO.FINANCEIRO]: 'Relatório Financeiro',
  [RELATORIO_DOMINIO.OPERACIONAL]: 'Relatório Operacional',
};

function escapeHtml(value: unknown): string {
  const str = value == null ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function buildFilename(dominio: string): string {
  const datePart = format(new Date(), 'yyyy-MM-dd');
  return `relatorio-${dominio}-${datePart}.pdf`;
}

function buildFiltrosHtml(body: PdfRelatorioBodySchema): string {
  const rows: string[] = [];

  const addRow = (label: string, value: unknown) => {
    if (value == null || value === '') return;
    rows.push(`<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`);
  };

  addRow('Domínio', body.dominio);
  addRow('Evento ID', body.evento_id);
  addRow('Membro ID', body.user_id);
  addRow('Data início', body.data_inicio);
  addRow('Data fim', body.data_fim);
  addRow('Tipo template', body.template_tipo);
  addRow('Tipo movimentação', body.tipo);
  addRow('Status', body.status);

  if (rows.length === 0) {
    return '<p><em>Nenhum filtro adicional aplicado.</em></p>';
  }

  return `<table class="meta"><tbody>${rows.join('')}</tbody></table>`;
}

function buildFormularioResumoHtml(resumo: RelatorioFormularioResumo): string {
  const porTipo = Object.entries(resumo.por_template_tipo)
    .map(([tipo, count]) => `<li>${escapeHtml(tipo)}: ${count}</li>`)
    .join('');

  return `
    <table class="summary">
      <tbody>
        <tr><th>Total de respostas</th><td>${resumo.total_respostas}</td></tr>
        <tr><th>Total de campos</th><td>${resumo.total_campos}</td></tr>
        <tr><th>Membros distintos</th><td>${resumo.membros_distintos}</td></tr>
        <tr><th>Por tipo de template</th><td><ul>${porTipo || '<li>—</li>'}</ul></td></tr>
      </tbody>
    </table>
  `;
}

function buildFinanceiroResumoHtml(resumo: RelatorioFinanceiroResumo): string {
  const porStatus = Object.entries(resumo.por_status)
    .map(([status, count]) => `<li>${escapeHtml(status)}: ${count}</li>`)
    .join('');

  return `
    <table class="summary">
      <tbody>
        <tr><th>Total de movimentações</th><td>${resumo.total_movimentacoes}</td></tr>
        <tr><th>Receber</th><td>${formatCurrency(resumo.totais.receber)}</td></tr>
        <tr><th>Pagar</th><td>${formatCurrency(resumo.totais.pagar)}</td></tr>
        <tr><th>Saldo</th><td>${formatCurrency(resumo.totais.saldo)}</td></tr>
        <tr><th>Por status</th><td><ul>${porStatus || '<li>—</li>'}</ul></td></tr>
      </tbody>
    </table>
  `;
}

function buildOperacionalResumoHtml(resumo: RelatorioOperacionalResumo): string {
  return `
    <table class="summary">
      <tbody>
        <tr><th>Evento ID</th><td>${resumo.evento_id ?? '—'}</td></tr>
        <tr><th>Total de diárias</th><td>${resumo.total_diarias}</td></tr>
        <tr><th>Total de respostas</th><td>${resumo.total_respostas}</td></tr>
        <tr><th>Diárias com resposta</th><td>${resumo.diarias_com_resposta}</td></tr>
      </tbody>
    </table>
  `;
}

function buildFormularioItemsHtml(items: RelatorioFormularioItem[]): string {
  if (items.length === 0) {
    return '<p><em>Nenhum registro encontrado.</em></p>';
  }

  const rows = items
    .map(
      (item) => `
        <tr>
          <td>${item.resposta_id}</td>
          <td>${escapeHtml(item.template_nome)}</td>
          <td>${escapeHtml(item.template_tipo)}</td>
          <td>${item.evento_id}</td>
          <td>${item.user_id}</td>
          <td>${escapeHtml(item.enviado_em)}</td>
          <td>${item.campos_preenchidos}</td>
        </tr>
      `,
    )
    .join('');

  return `
    <table class="data">
      <thead>
        <tr>
          <th>ID</th>
          <th>Template</th>
          <th>Tipo</th>
          <th>Evento</th>
          <th>Membro</th>
          <th>Enviado em</th>
          <th>Campos</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function buildFinanceiroItemsHtml(items: MovimentacaoItem[]): string {
  if (items.length === 0) {
    return '<p><em>Nenhum registro encontrado.</em></p>';
  }

  const rows = items
    .map(
      (item) => `
        <tr>
          <td>${item.id}</td>
          <td>${escapeHtml(item.tipo)}</td>
          <td>${escapeHtml(item.descricao)}</td>
          <td>${formatCurrency(item.valor)}</td>
          <td>${escapeHtml(item.data)}</td>
          <td>${escapeHtml(item.status)}</td>
          <td>${escapeHtml(item.evento_nome ?? item.evento_id)}</td>
        </tr>
      `,
    )
    .join('');

  return `
    <table class="data">
      <thead>
        <tr>
          <th>ID</th>
          <th>Tipo</th>
          <th>Descrição</th>
          <th>Valor</th>
          <th>Data</th>
          <th>Status</th>
          <th>Evento</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function buildOperacionalItemsHtml(items: RelatorioOperacionalItem[]): string {
  if (items.length === 0) {
    return '<p><em>Nenhum registro encontrado.</em></p>';
  }

  const rows = items
    .map(
      (item) => `
        <tr>
          <td>${item.diaria_id}</td>
          <td>${item.evento_id}</td>
          <td>${escapeHtml(item.data || '—')}</td>
          <td>${item.respostas}</td>
        </tr>
      `,
    )
    .join('');

  return `
    <table class="data">
      <thead>
        <tr>
          <th>Diária</th>
          <th>Evento</th>
          <th>Data</th>
          <th>Respostas</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function buildHtml(titulo: string, body: PdfRelatorioBodySchema, relatorio: RelatorioQueryResponse): string {
  const generatedAt = format(new Date(), 'dd/MM/yyyy HH:mm');
  const filtrosHtml = buildFiltrosHtml(body);

  let resumoHtml = '';
  let itemsHtml = '';
  let truncatedNote = '';

  const total = relatorio.dados.total;
  const shown = relatorio.dados.items.length;
  if (total > shown) {
    truncatedNote = `<p class="note">Exibindo ${shown} de ${total} registros (limite de ${PDF_MAX_ITEMS} para PDF).</p>`;
  }

  switch (relatorio.dominio) {
    case RELATORIO_DOMINIO.FORMULARIOS:
      resumoHtml = buildFormularioResumoHtml(relatorio.resumo);
      itemsHtml = buildFormularioItemsHtml(relatorio.dados.items);
      break;
    case RELATORIO_DOMINIO.FINANCEIRO:
      resumoHtml = buildFinanceiroResumoHtml(relatorio.resumo);
      itemsHtml = buildFinanceiroItemsHtml(relatorio.dados.items);
      break;
    case RELATORIO_DOMINIO.OPERACIONAL:
      resumoHtml = buildOperacionalResumoHtml(relatorio.resumo);
      itemsHtml = buildOperacionalItemsHtml(relatorio.dados.items);
      break;
  }

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(titulo)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #1a1a1a; margin: 0; padding: 0; }
    h1 { font-size: 20px; margin: 0 0 4px; color: #111; }
    h2 { font-size: 14px; margin: 24px 0 8px; color: #333; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
    .header { margin-bottom: 16px; }
    .generated { color: #666; font-size: 10px; margin: 0; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f5f5f5; font-weight: 600; }
    table.meta th { width: 160px; }
    table.data th { background: #e8eef5; font-size: 10px; }
    table.data td { font-size: 10px; }
    ul { margin: 0; padding-left: 16px; }
    .note { color: #666; font-style: italic; font-size: 10px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${escapeHtml(titulo)}</h1>
    <p class="generated">Gerado em ${generatedAt}</p>
  </div>

  <h2>Filtros aplicados</h2>
  ${filtrosHtml}

  <h2>Resumo</h2>
  ${resumoHtml}

  <h2>Detalhamento</h2>
  ${truncatedNote}
  ${itemsHtml}
</body>
</html>`;
}

export class PdfRelatorioService {
  async generate(body: PdfRelatorioBodySchema): Promise<PdfRelatorioResult> {
    const relatorio = await relatorioQueryService.query({
      dominio: body.dominio,
      evento_id: body.evento_id,
      user_id: body.user_id,
      data_inicio: body.data_inicio,
      data_fim: body.data_fim,
      template_tipo: body.template_tipo,
      tipo: body.tipo,
      status: body.status,
      page: 1,
      limit: PDF_MAX_ITEMS,
    });

    const titulo = body.titulo ?? DEFAULT_TITULOS[body.dominio] ?? 'Relatório';
    const html = buildHtml(titulo, body, relatorio);
    const { buffer } = await htmlToPdf({ html });

    return {
      filename: buildFilename(body.dominio),
      buffer,
    };
  }
}

export const pdfRelatorioService = new PdfRelatorioService();
