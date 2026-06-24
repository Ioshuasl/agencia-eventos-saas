import sequelize from '../../../shared/config/database.js';

import { AppError } from '../../../shared/utils/app_error.js';

import {

  buildPaginatedResult,

  parsePagination,

  type PaginatedResult,

} from '../../../shared/utils/pagination.js';

import type {

  CreatePlanoContasCategoriaInput,

  PlanoContasCategoriaAttributes,

  PlanoContasCategoriaTree,

  UpdatePlanoContasCategoriaInput,

} from '../interfaces/plano_contas_interface.js';

import { planoContasRepository } from '../repositories/plano_contas_repository.js';

import type {

  CreatePlanoContasCategoriaSchema,

  ListPlanoContasCategoriasQuerySchema,

  UpdatePlanoContasCategoriaSchema,

} from '../schemas/plano_contas_schema.js';



export class PlanoContasService {

  async create(data: CreatePlanoContasCategoriaSchema): Promise<PlanoContasCategoriaAttributes> {

    await this.validateParent(data.pai_id ?? null, data.tipo, undefined);



    const input: CreatePlanoContasCategoriaInput = {

      nome: data.nome,

      tipo: data.tipo,

      codigo: data.codigo,

      pai_id: data.pai_id,

      ativo: data.ativo,

    };



    return sequelize.transaction((transaction) => planoContasRepository.create(input, transaction));

  }



  async listFlat(

    query: ListPlanoContasCategoriasQuerySchema,

  ): Promise<PaginatedResult<PlanoContasCategoriaAttributes>> {

    const pagination = parsePagination(query);

    const filters = {

      tipo: query.tipo,

      ativo: query.ativo,

    };



    const { rows, count } = await planoContasRepository.findAndCountAll(

      filters,

      pagination.offset,

      pagination.limit,

    );



    return buildPaginatedResult(rows, count, pagination);

  }



  async listHierarchy(

    query: ListPlanoContasCategoriasQuerySchema,

  ): Promise<{ data: PlanoContasCategoriaTree[] }> {

    const rows = await planoContasRepository.findAll({

      tipo: query.tipo,

      ativo: query.ativo,

    });



    return { data: this.buildTree(rows) };

  }



  async findById(id: number): Promise<PlanoContasCategoriaAttributes & { filhos: PlanoContasCategoriaAttributes[] }> {

    const categoria = await planoContasRepository.findById(id);

    if (!categoria) {

      throw new AppError(404, 'Categoria do plano de contas não encontrada');

    }



    const all = await planoContasRepository.findAll({});

    const filhos = all.filter((item) => item.pai_id === id);



    return { ...categoria, filhos };

  }



  async update(

    id: number,

    data: UpdatePlanoContasCategoriaSchema,

  ): Promise<PlanoContasCategoriaAttributes> {

    const current = await this.findById(id);



    if (data.pai_id !== undefined) {

      await this.validateParent(data.pai_id, data.tipo ?? current.tipo, id);

    } else if (data.tipo !== undefined && data.tipo !== current.tipo) {

      await this.assertTipoCompatibleWithChildren(id, data.tipo);

      if (current.pai_id != null) {

        await this.validateParent(current.pai_id, data.tipo, id);

      }

    }



    const input: UpdatePlanoContasCategoriaInput = {

      nome: data.nome,

      tipo: data.tipo,

      codigo: data.codigo,

      pai_id: data.pai_id,

      ativo: data.ativo,

    };



    const updated = await sequelize.transaction((transaction) =>

      planoContasRepository.update(id, input, transaction),

    );



    if (!updated) {

      throw new AppError(404, 'Categoria do plano de contas não encontrada');

    }



    return updated;

  }



  async delete(id: number): Promise<void> {

    await this.findById(id);



    const childCount = await planoContasRepository.countChildren(id);

    if (childCount > 0) {

      throw new AppError(409, 'Não é possível excluir categoria com subcategorias vinculadas');

    }



    const deleted = await sequelize.transaction((transaction) =>

      planoContasRepository.delete(id, transaction),

    );



    if (!deleted) {

      throw new AppError(404, 'Categoria do plano de contas não encontrada');

    }

  }



  private buildTree(rows: PlanoContasCategoriaAttributes[]): PlanoContasCategoriaTree[] {

    const byParent = new Map<number | null, PlanoContasCategoriaAttributes[]>();



    for (const row of rows) {

      const key = row.pai_id;

      const group = byParent.get(key) ?? [];

      group.push(row);

      byParent.set(key, group);

    }



    const attachChildren = (node: PlanoContasCategoriaAttributes): PlanoContasCategoriaTree => {

      const children = byParent.get(node.id) ?? [];

      return {

        ...node,

        filhos: children.map(attachChildren),

      };

    };



    const roots = byParent.get(null) ?? [];

    return roots.map(attachChildren);

  }



  private async validateParent(

    paiId: number | null,

    tipo: PlanoContasCategoriaAttributes['tipo'],

    currentId: number | undefined,

  ): Promise<void> {

    if (paiId == null) return;



    if (currentId != null && paiId === currentId) {

      throw new AppError(400, 'Categoria não pode ser pai de si mesma');

    }



    const parent = await planoContasRepository.findById(paiId);

    if (!parent) {

      throw new AppError(404, 'Categoria pai não encontrada');

    }



    if (parent.tipo !== tipo) {

      throw new AppError(400, 'Categoria pai deve ter o mesmo tipo (receita ou despesa)');

    }



    if (currentId != null) {

      await this.assertNoCycle(currentId, paiId);

    }

  }



  private async assertNoCycle(currentId: number, paiId: number): Promise<void> {

    let cursor: number | null = paiId;

    const visited = new Set<number>();



    while (cursor != null) {

      if (cursor === currentId) {

        throw new AppError(400, 'Referência circular detectada na hierarquia do plano de contas');

      }



      if (visited.has(cursor)) break;

      visited.add(cursor);



      const node = await planoContasRepository.findById(cursor);

      cursor = node?.pai_id ?? null;

    }

  }



  private async assertTipoCompatibleWithChildren(

    id: number,

    newTipo: PlanoContasCategoriaAttributes['tipo'],

  ): Promise<void> {

    const all = await planoContasRepository.findAll({});

    const descendants = this.collectDescendantIds(id, all);

    const incompatible = all.find(

      (item) => descendants.has(item.id) && item.tipo !== newTipo,

    );



    if (incompatible) {

      throw new AppError(

        409,

        'Não é possível alterar o tipo enquanto houver subcategorias com tipo diferente',

      );

    }

  }



  private collectDescendantIds(

    rootId: number,

    rows: PlanoContasCategoriaAttributes[],

  ): Set<number> {

    const descendants = new Set<number>();

    const queue = rows.filter((row) => row.pai_id === rootId).map((row) => row.id);



    while (queue.length > 0) {

      const current = queue.shift()!;

      if (descendants.has(current)) continue;

      descendants.add(current);

      for (const row of rows) {

        if (row.pai_id === current) {

          queue.push(row.id);

        }

      }

    }



    return descendants;

  }

}



export const planoContasService = new PlanoContasService();

