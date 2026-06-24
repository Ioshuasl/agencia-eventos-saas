import { QueryTypes } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { DESPESA_STATUS } from '../enum/despesa_status_enum.js';
import { RECEITA_PARCELA_STATUS } from '../enum/receita_parcela_status_enum.js';
import { RECEITA_STATUS } from '../enum/receita_status_enum.js';
import type { CurvaCaixaPonto } from '../interfaces/financeiro_grafico_interface.js';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number.parseFloat(value);
  return 0;
}

type FluxoRow = { periodo: string; total: string | number };

export class FinanceiroVisaoRepository {
  async getReceitasPorPeriodo(
    dataInicio: string,
    dataFim: string,
  ): Promise<Map<string, number>> {
    const rows = await sequelize.query<FluxoRow>(
      `
      SELECT to_char(rp.vencimento, 'YYYY-MM') AS periodo,
             COALESCE(SUM(rp.valor), 0) AS total
      FROM receita_parcelas rp
      INNER JOIN receitas r ON r.id = rp.receita_id
      WHERE r.status <> 'cancelada'
        AND rp.status = 'pago'
        AND rp.vencimento BETWEEN :dataInicio AND :dataFim
      GROUP BY 1
      ORDER BY 1
      `,
      {
        replacements: { dataInicio, dataFim },
        type: QueryTypes.SELECT,
      },
    );

    const map = new Map<string, number>();
    for (const row of rows) {
      map.set(row.periodo, roundMoney(toNumber(row.total)));
    }
    return map;
  }

  async getDespesasPorPeriodo(
    dataInicio: string,
    dataFim: string,
  ): Promise<Map<string, number>> {
    const rows = await sequelize.query<FluxoRow>(
      `
      SELECT to_char(d.updated_at, 'YYYY-MM') AS periodo,
             COALESCE(SUM(d.valor), 0) AS total
      FROM despesas d
      WHERE d.status = 'paga'
        AND d.updated_at::date BETWEEN :dataInicio AND :dataFim
      GROUP BY 1
      ORDER BY 1
      `,
      {
        replacements: { dataInicio, dataFim },
        type: QueryTypes.SELECT,
      },
    );

    const map = new Map<string, number>();
    for (const row of rows) {
      map.set(row.periodo, roundMoney(toNumber(row.total)));
    }
    return map;
  }

  async getTotaisPeriodo(
    dataInicio: string,
    dataFim: string,
  ): Promise<{ receitas: number; despesas: number }> {
    const [receitasRow] = await sequelize.query<{ total: string | number }>(
      `
      SELECT COALESCE(SUM(rp.valor), 0) AS total
      FROM receita_parcelas rp
      INNER JOIN receitas r ON r.id = rp.receita_id
      WHERE r.status <> 'cancelada'
        AND rp.status = 'pago'
        AND rp.vencimento BETWEEN :dataInicio AND :dataFim
      `,
      {
        replacements: { dataInicio, dataFim },
        type: QueryTypes.SELECT,
      },
    );

    const [despesasRow] = await sequelize.query<{ total: string | number }>(
      `
      SELECT COALESCE(SUM(d.valor), 0) AS total
      FROM despesas d
      WHERE d.status = 'paga'
        AND d.updated_at::date BETWEEN :dataInicio AND :dataFim
      `,
      {
        replacements: { dataInicio, dataFim },
        type: QueryTypes.SELECT,
      },
    );

    return {
      receitas: roundMoney(toNumber(receitasRow?.total)),
      despesas: roundMoney(toNumber(despesasRow?.total)),
    };
  }

  async getTotaisPagos(): Promise<{ receitas: number; despesas: number }> {
    const [receitasRow] = await sequelize.query<{ total: string | number }>(
      `
      SELECT COALESCE(SUM(rp.valor), 0) AS total
      FROM receita_parcelas rp
      INNER JOIN receitas r ON r.id = rp.receita_id
      WHERE r.status <> :receitaCancelada
        AND rp.status = :parcelaPaga
      `,
      {
        replacements: {
          receitaCancelada: RECEITA_STATUS.CANCELADA,
          parcelaPaga: RECEITA_PARCELA_STATUS.PAGO,
        },
        type: QueryTypes.SELECT,
      },
    );

    const [despesasRow] = await sequelize.query<{ total: string | number }>(
      `
      SELECT COALESCE(SUM(d.valor), 0) AS total
      FROM despesas d
      WHERE d.status = :despesaPaga
      `,
      {
        replacements: { despesaPaga: DESPESA_STATUS.PAGA },
        type: QueryTypes.SELECT,
      },
    );

    return {
      receitas: roundMoney(toNumber(receitasRow?.total)),
      despesas: roundMoney(toNumber(despesasRow?.total)),
    };
  }

  async getPendenciasRecebimento(): Promise<number> {
    const [row] = await sequelize.query<{ total: string | number }>(
      `
      SELECT COALESCE(SUM(rp.valor), 0) AS total
      FROM receita_parcelas rp
      INNER JOIN receitas r ON r.id = rp.receita_id
      WHERE r.status <> :receitaCancelada
        AND rp.status IN (:parcelaPendente, :parcelaVencido)
      `,
      {
        replacements: {
          receitaCancelada: RECEITA_STATUS.CANCELADA,
          parcelaPendente: RECEITA_PARCELA_STATUS.PENDENTE,
          parcelaVencido: RECEITA_PARCELA_STATUS.VENCIDO,
        },
        type: QueryTypes.SELECT,
      },
    );

    return roundMoney(toNumber(row?.total));
  }

  async getPendenciasDespesas(): Promise<number> {
    const [row] = await sequelize.query<{ total: string | number }>(
      `
      SELECT COALESCE(SUM(d.valor), 0) AS total
      FROM despesas d
      WHERE d.status IN (:despesaPendente, :despesaParcial)
      `,
      {
        replacements: {
          despesaPendente: DESPESA_STATUS.PENDENTE,
          despesaParcial: DESPESA_STATUS.PARCIAL,
        },
        type: QueryTypes.SELECT,
      },
    );

    return roundMoney(toNumber(row?.total));
  }

  async getSaldoPagamentosMembros(): Promise<number> {
    const [row] = await sequelize.query<{ total: string | number }>(
      `
      SELECT COALESCE(SUM(pm.saldo), 0) AS total
      FROM pagamentos_membros pm
      WHERE pm.saldo > 0
      `,
      { type: QueryTypes.SELECT },
    );

    return roundMoney(toNumber(row?.total));
  }

  buildCurvaCaixa(
    dataInicio: string,
    dataFim: string,
    receitasPorPeriodo: Map<string, number>,
    despesasPorPeriodo: Map<string, number>,
  ): CurvaCaixaPonto[] {
    const periodos = new Set<string>([
      ...receitasPorPeriodo.keys(),
      ...despesasPorPeriodo.keys(),
    ]);

    if (periodos.size === 0) {
      return [];
    }

    const sorted = [...periodos].sort();
    const first = sorted[0]!;
    const last = sorted[sorted.length - 1]!;
    const start = dataInicio.slice(0, 7) <= first ? first : dataInicio.slice(0, 7);
    const end = dataFim.slice(0, 7) >= last ? last : dataFim.slice(0, 7);

    const allMonths: string[] = [];
    let [year, month] = start.split('-').map(Number) as [number, number];
    const [endYear, endMonth] = end.split('-').map(Number) as [number, number];

    while (year < endYear || (year === endYear && month <= endMonth)) {
      allMonths.push(`${year}-${String(month).padStart(2, '0')}`);
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }

    return allMonths.map((periodo) => {
      const receitas = receitasPorPeriodo.get(periodo) ?? 0;
      const despesas = despesasPorPeriodo.get(periodo) ?? 0;
      return {
        periodo,
        receitas,
        despesas,
        saldo: roundMoney(receitas - despesas),
      };
    });
  }
}

export const financeiroVisaoRepository = new FinanceiroVisaoRepository();
