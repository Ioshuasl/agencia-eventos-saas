import { Op, type Transaction, type WhereOptions } from 'sequelize';

import type {

  CreatePlanoContasCategoriaInput,

  ListPlanoContasCategoriasFilters,

  PlanoContasCategoriaAttributes,

  UpdatePlanoContasCategoriaInput,

} from '../interfaces/plano_contas_interface.js';

import { PlanoContasCategoria } from '../models/plano_contas_categoria_model.js';



function toAttributes(

  row: InstanceType<typeof PlanoContasCategoria>,

): PlanoContasCategoriaAttributes {

  return row.get({ plain: true }) as PlanoContasCategoriaAttributes;

}



export class PlanoContasRepository {

  async findById(

    id: number,

    transaction?: Transaction,

  ): Promise<PlanoContasCategoriaAttributes | null> {

    const row = await PlanoContasCategoria.findByPk(id, { transaction });

    return row ? toAttributes(row) : null;

  }



  async findAll(

    filters: ListPlanoContasCategoriasFilters,

  ): Promise<PlanoContasCategoriaAttributes[]> {

    const where = this.buildWhere(filters);

    const rows = await PlanoContasCategoria.findAll({

      where,

      order: [

        ['tipo', 'ASC'],

        ['nome', 'ASC'],

      ],

    });

    return rows.map(toAttributes);

  }



  async findAndCountAll(

    filters: ListPlanoContasCategoriasFilters,

    offset: number,

    limit: number,

  ): Promise<{ rows: PlanoContasCategoriaAttributes[]; count: number }> {

    const where = this.buildWhere(filters);

    const { rows, count } = await PlanoContasCategoria.findAndCountAll({

      where,

      offset,

      limit,

      order: [

        ['tipo', 'ASC'],

        ['nome', 'ASC'],

      ],

    });



    return {

      rows: rows.map(toAttributes),

      count,

    };

  }



  async countChildren(id: number, transaction?: Transaction): Promise<number> {

    return PlanoContasCategoria.count({ where: { pai_id: id }, transaction });

  }



  async create(

    data: CreatePlanoContasCategoriaInput,

    transaction: Transaction,

  ): Promise<PlanoContasCategoriaAttributes> {

    const row = await PlanoContasCategoria.create(

      {

        nome: data.nome.trim(),

        tipo: data.tipo,

        codigo: data.codigo ?? null,

        pai_id: data.pai_id ?? null,

        ativo: data.ativo ?? true,

      },

      { transaction },

    );



    return toAttributes(row);

  }



  async update(

    id: number,

    data: UpdatePlanoContasCategoriaInput,

    transaction: Transaction,

  ): Promise<PlanoContasCategoriaAttributes | null> {

    const payload: Partial<PlanoContasCategoriaAttributes> = {};

    if (data.nome !== undefined) payload.nome = data.nome.trim();

    if (data.tipo !== undefined) payload.tipo = data.tipo;

    if (data.codigo !== undefined) payload.codigo = data.codigo;

    if (data.pai_id !== undefined) payload.pai_id = data.pai_id;

    if (data.ativo !== undefined) payload.ativo = data.ativo;



    if (Object.keys(payload).length > 0) {

      await PlanoContasCategoria.update(payload, { where: { id }, transaction });

    }



    return this.findById(id, transaction);

  }



  async delete(id: number, transaction?: Transaction): Promise<boolean> {

    const deleted = await PlanoContasCategoria.destroy({ where: { id }, transaction });

    return deleted > 0;

  }



  private buildWhere(filters: ListPlanoContasCategoriasFilters): WhereOptions {

    const conditions: WhereOptions[] = [];



    if (filters.tipo !== undefined) {

      conditions.push({ tipo: filters.tipo });

    }



    if (filters.ativo !== undefined) {

      conditions.push({ ativo: filters.ativo });

    }



    return conditions.length > 0 ? { [Op.and]: conditions } : {};

  }

}



export const planoContasRepository = new PlanoContasRepository();

