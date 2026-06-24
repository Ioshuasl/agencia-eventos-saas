import { QueryTypes } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { DESPESA_STATUS } from '../enum/despesa_status_enum.js';
import { RECEITA_PARCELA_STATUS } from '../enum/receita_parcela_status_enum.js';
import { RECEITA_STATUS } from '../enum/receita_status_enum.js';
import {
  MOVIMENTACAO_TIPO,
  type ListMovimentacoesFilters,
  type MovimentacaoContraparte,
  type MovimentacaoItem,
  type MovimentacaoStatus,
  type MovimentacaoTotais,
  type MovimentacaoTipo,
} from '../interfaces/movimentacao_interface.js';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number.parseFloat(value);
  return 0;
}

type MovimentacaoRow = {
  origem_id: number;
  tipo: MovimentacaoTipo;
  descricao: string;
  valor: string | number;
  data: string;
  status: MovimentacaoStatus;
  evento_id: number | null;
  evento_nome: string | null;
  contraparte_tipo: 'cliente' | 'membro' | 'fornecedor' | null;
  contraparte_id: number | null;
  contraparte_nome: string | null;
};

function toItem(row: MovimentacaoRow): MovimentacaoItem {
  let contraparte: MovimentacaoContraparte | null = null;
  if (row.contraparte_tipo && row.contraparte_id && row.contraparte_nome) {
    contraparte = {
      tipo: row.contraparte_tipo,
      id: row.contraparte_id,
      nome: row.contraparte_nome,
    };
  }

  return {
    id: row.origem_id,
    tipo: row.tipo,
    origem_id: row.origem_id,
    descricao: row.descricao,
    valor: roundMoney(toNumber(row.valor)),
    data: String(row.data).slice(0, 10),
    status: row.status,
    evento_id: row.evento_id,
    evento_nome: row.evento_nome,
    contraparte,
  };
}

function buildReceberSelect(): string {
  return `
    SELECT
      rp.id AS origem_id,
      '${MOVIMENTACAO_TIPO.RECEBER}' AS tipo,
      CONCAT('Receita #', r.id, ' — parcela') AS descricao,
      rp.valor,
      rp.vencimento::text AS data,
      CASE
        WHEN rp.status = '${RECEITA_PARCELA_STATUS.PAGO}' THEN '${RECEITA_PARCELA_STATUS.PAGO}'
        WHEN rp.vencimento < CURRENT_DATE THEN '${RECEITA_PARCELA_STATUS.VENCIDO}'
        ELSE '${RECEITA_PARCELA_STATUS.PENDENTE}'
      END AS status,
      r.evento_id,
      e.nome AS evento_nome,
      'cliente' AS contraparte_tipo,
      r.cliente_id AS contraparte_id,
      COALESCE(cpf.nome, pj.razao_social) AS contraparte_nome
    FROM receita_parcelas rp
    INNER JOIN receitas r ON r.id = rp.receita_id
    LEFT JOIN eventos e ON e.id = r.evento_id
    LEFT JOIN clientes c ON c.id = r.cliente_id
    LEFT JOIN clientes_pf cpf ON cpf.cliente_id = c.id
    LEFT JOIN clientes_pj pj ON pj.cliente_id = c.id
    WHERE r.status <> '${RECEITA_STATUS.CANCELADA}'
  `;
}

function buildPagarSelect(): string {
  return `
    SELECT
      d.id AS origem_id,
      '${MOVIMENTACAO_TIPO.PAGAR}' AS tipo,
      d.descricao,
      d.valor,
      d.created_at::date::text AS data,
      d.status::text AS status,
      d.evento_id,
      e.nome AS evento_nome,
      CASE
        WHEN d.membro_id IS NOT NULL THEN 'membro'
        WHEN d.fornecedor_id IS NOT NULL THEN 'fornecedor'
        ELSE NULL
      END AS contraparte_tipo,
      COALESCE(d.membro_id, d.fornecedor_id) AS contraparte_id,
      COALESCE(m.nome, f.nome) AS contraparte_nome
    FROM despesas d
    LEFT JOIN eventos e ON e.id = d.evento_id
    LEFT JOIN membros m ON m.id = d.membro_id
    LEFT JOIN fornecedores f ON f.id = d.fornecedor_id
    WHERE d.status <> '${DESPESA_STATUS.CANCELADA}'
  `;
}

function buildFilterClauses(
  filters: ListMovimentacoesFilters,
  side: MovimentacaoTipo,
): { sql: string; replacements: Record<string, unknown> } {
  const clauses: string[] = [];
  const replacements: Record<string, unknown> = {};

  if (filters.data_inicio) {
    clauses.push(`${side === MOVIMENTACAO_TIPO.RECEBER ? 'rp.vencimento' : 'd.created_at::date'} >= :dataInicio`);
    replacements.dataInicio = filters.data_inicio;
  }

  if (filters.data_fim) {
    clauses.push(`${side === MOVIMENTACAO_TIPO.RECEBER ? 'rp.vencimento' : 'd.created_at::date'} <= :dataFim`);
    replacements.dataFim = filters.data_fim;
  }

  if (filters.evento_id !== undefined) {
    clauses.push(`${side === MOVIMENTACAO_TIPO.RECEBER ? 'r.evento_id' : 'd.evento_id'} = :eventoId`);
    replacements.eventoId = filters.evento_id;
  }

  if (filters.status) {
    if (side === MOVIMENTACAO_TIPO.RECEBER) {
      clauses.push(`(
        CASE
          WHEN rp.status = '${RECEITA_PARCELA_STATUS.PAGO}' THEN '${RECEITA_PARCELA_STATUS.PAGO}'
          WHEN rp.vencimento < CURRENT_DATE THEN '${RECEITA_PARCELA_STATUS.VENCIDO}'
          ELSE '${RECEITA_PARCELA_STATUS.PENDENTE}'
        END
      ) = :statusReceber`);
      replacements.statusReceber = filters.status;
    } else {
      clauses.push('d.status = :statusPagar');
      replacements.statusPagar = filters.status;
    }
  }

  return {
    sql: clauses.length > 0 ? ` AND ${clauses.join(' AND ')}` : '',
    replacements,
  };
}

function buildMovimentacoesCte(filters: ListMovimentacoesFilters): {
  cte: string;
  replacements: Record<string, unknown>;
} {
  const parts: string[] = [];
  const replacements: Record<string, unknown> = {};

  if (filters.tipo === undefined || filters.tipo === MOVIMENTACAO_TIPO.RECEBER) {
    const receberFilters = buildFilterClauses(filters, MOVIMENTACAO_TIPO.RECEBER);
    parts.push(`${buildReceberSelect()}${receberFilters.sql}`);
    Object.assign(replacements, receberFilters.replacements);
  }

  if (filters.tipo === undefined || filters.tipo === MOVIMENTACAO_TIPO.PAGAR) {
    const pagarFilters = buildFilterClauses(filters, MOVIMENTACAO_TIPO.PAGAR);
    parts.push(`${buildPagarSelect()}${pagarFilters.sql}`);
    Object.assign(replacements, pagarFilters.replacements);
  }

  if (parts.length === 0) {
    parts.push(`${buildReceberSelect()} AND 1 = 0`);
  }

  return {
    cte: `WITH movimentacoes AS (${parts.join(' UNION ALL ')})`,
    replacements,
  };
}

export class MovimentacaoRepository {
  async list(
    filters: ListMovimentacoesFilters,
    offset: number,
    limit: number,
  ): Promise<{ items: MovimentacaoItem[]; total: number; totais: MovimentacaoTotais }> {
    const { cte, replacements } = buildMovimentacoesCte(filters);

    const [countRow] = await sequelize.query<{ total: string | number }>(
      `
      ${cte}
      SELECT COUNT(*)::int AS total FROM movimentacoes
      `,
      {
        replacements,
        type: QueryTypes.SELECT,
      },
    );

    const [totaisRow] = await sequelize.query<{ receber: string | number; pagar: string | number }>(
      `
      ${cte}
      SELECT
        COALESCE(SUM(CASE WHEN tipo = '${MOVIMENTACAO_TIPO.RECEBER}' THEN valor ELSE 0 END), 0) AS receber,
        COALESCE(SUM(CASE WHEN tipo = '${MOVIMENTACAO_TIPO.PAGAR}' THEN valor ELSE 0 END), 0) AS pagar
      FROM movimentacoes
      `,
      {
        replacements,
        type: QueryTypes.SELECT,
      },
    );

    const rows = await sequelize.query<MovimentacaoRow>(
      `
      ${cte}
      SELECT * FROM movimentacoes
      ORDER BY data DESC, origem_id DESC
      LIMIT :limit OFFSET :offset
      `,
      {
        replacements: { ...replacements, limit, offset },
        type: QueryTypes.SELECT,
      },
    );

    const receber = roundMoney(toNumber(totaisRow?.receber));
    const pagar = roundMoney(toNumber(totaisRow?.pagar));

    return {
      items: rows.map(toItem),
      total: toNumber(countRow?.total),
      totais: {
        receber,
        pagar,
        saldo: roundMoney(receber - pagar),
      },
    };
  }

  async listAll(filters: ListMovimentacoesFilters): Promise<MovimentacaoItem[]> {
    const { cte, replacements } = buildMovimentacoesCte(filters);

    const rows = await sequelize.query<MovimentacaoRow>(
      `
      ${cte}
      SELECT * FROM movimentacoes
      ORDER BY data DESC, origem_id DESC
      `,
      {
        replacements,
        type: QueryTypes.SELECT,
      },
    );

    return rows.map(toItem);
  }
}

export const movimentacaoRepository = new MovimentacaoRepository();
