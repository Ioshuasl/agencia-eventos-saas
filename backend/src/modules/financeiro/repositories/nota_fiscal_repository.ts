import { Op, type Transaction, type WhereOptions } from 'sequelize';

import type {

  CreateNotaFiscalInput,

  ListNotasFiscaisFilters,

  NotaFiscalAttributes,

  UpdateNotaFiscalInput,

} from '../interfaces/nota_fiscal_interface.js';

import { NotaFiscal } from '../models/nota_fiscal_model.js';



function toNumber(value: unknown): number {

  if (typeof value === 'number') return value;

  if (typeof value === 'string') return Number.parseFloat(value);

  return 0;

}



function roundMoney(value: number): number {

  return Math.round(value * 100) / 100;

}



function toAttributes(row: InstanceType<typeof NotaFiscal>): NotaFiscalAttributes {

  const plain = row.get({ plain: true }) as NotaFiscalAttributes;

  return {

    ...plain,

    valor: roundMoney(toNumber(plain.valor)),

  };

}



export class NotaFiscalRepository {

  async findById(id: number, transaction?: Transaction): Promise<NotaFiscalAttributes | null> {

    const row = await NotaFiscal.findByPk(id, { transaction });

    return row ? toAttributes(row) : null;

  }



  async findAndCountAll(

    filters: ListNotasFiscaisFilters,

    offset: number,

    limit: number,

  ): Promise<{ rows: NotaFiscalAttributes[]; count: number }> {

    const where = this.buildWhere(filters);

    const { rows, count } = await NotaFiscal.findAndCountAll({

      where,

      offset,

      limit,

      order: [['emitida_em', 'DESC']],

    });



    return {

      rows: rows.map(toAttributes),

      count,

    };

  }



  async create(data: CreateNotaFiscalInput, transaction: Transaction): Promise<NotaFiscalAttributes> {

    const row = await NotaFiscal.create(

      {

        evento_id: data.evento_id ?? null,

        tipo: data.tipo,

        numero: data.numero.trim(),

        serie: data.serie ?? null,

        valor: roundMoney(data.valor),

        emitida_em: data.emitida_em,

        status: data.status,

        arquivo_url: data.arquivo_url ?? null,

      },

      { transaction },

    );



    return toAttributes(row);

  }



  async update(

    id: number,

    data: UpdateNotaFiscalInput,

    transaction: Transaction,

  ): Promise<NotaFiscalAttributes | null> {

    const payload: Partial<NotaFiscalAttributes> = {};

    if (data.evento_id !== undefined) payload.evento_id = data.evento_id;

    if (data.tipo !== undefined) payload.tipo = data.tipo;

    if (data.numero !== undefined) payload.numero = data.numero.trim();

    if (data.serie !== undefined) payload.serie = data.serie;

    if (data.valor !== undefined) payload.valor = roundMoney(data.valor);

    if (data.emitida_em !== undefined) payload.emitida_em = data.emitida_em;

    if (data.status !== undefined) payload.status = data.status;

    if (data.arquivo_url !== undefined) payload.arquivo_url = data.arquivo_url;



    if (Object.keys(payload).length > 0) {

      await NotaFiscal.update(payload, { where: { id }, transaction });

    }



    return this.findById(id, transaction);

  }



  async delete(id: number, transaction?: Transaction): Promise<boolean> {

    const deleted = await NotaFiscal.destroy({ where: { id }, transaction });

    return deleted > 0;

  }



  private buildWhere(filters: ListNotasFiscaisFilters): WhereOptions {

    const conditions: WhereOptions[] = [];



    if (filters.evento_id !== undefined) {

      conditions.push({ evento_id: filters.evento_id });

    }



    if (filters.tipo !== undefined) {

      conditions.push({ tipo: filters.tipo });

    }



    if (filters.status !== undefined) {

      conditions.push({ status: filters.status });

    }



    return conditions.length > 0 ? { [Op.and]: conditions } : {};

  }

}



export const notaFiscalRepository = new NotaFiscalRepository();

