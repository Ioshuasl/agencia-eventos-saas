import { type Transaction, type WhereOptions } from 'sequelize';

import type {

  ChecklistAttributes,

  ChecklistPublic,

  CreateChecklistInput,

  ListChecklistsFilters,

  UpdateChecklistInput,

} from '../interfaces/checklist_interface.js';

import type {

  ChecklistItemAttributes,

  CreateChecklistItemInput,

  UpdateChecklistItemInput,

} from '../interfaces/checklist_item_interface.js';

import { ChecklistItem } from '../models/checklist_item_model.js';

import { Checklist } from '../models/checklist_model.js';



type ChecklistRow = InstanceType<typeof Checklist> & {

  itens?: InstanceType<typeof ChecklistItem>[];

};



const includeItens = [{ model: ChecklistItem, as: 'itens', required: false }] as const;



function toChecklistAttributes(row: InstanceType<typeof Checklist>): ChecklistAttributes {

  return row.get({ plain: true }) as ChecklistAttributes;

}



function toItemAttributes(row: InstanceType<typeof ChecklistItem>): ChecklistItemAttributes {

  return row.get({ plain: true }) as ChecklistItemAttributes;

}



function toPublic(row: ChecklistRow): ChecklistPublic {

  const base = toChecklistAttributes(row);

  const itens = (row.itens ?? [])

    .map((item) => toItemAttributes(item))

    .sort((a, b) => a.id - b.id);

  return { ...base, itens };

}



function buildListWhere(filters: ListChecklistsFilters): WhereOptions {

  if (filters.evento_id === undefined) return {};

  return { evento_id: filters.evento_id };

}



function normalizeDescricao(descricao: string): string {

  return descricao.trim();

}



export class ChecklistRepository {

  async create(data: CreateChecklistInput, transaction: Transaction): Promise<ChecklistPublic> {

    const checklist = await Checklist.create(

      {

        evento_id: data.evento_id,

        nome: data.nome.trim(),

      },

      { transaction },

    );



    const checklistId = (checklist.get({ plain: true }) as ChecklistAttributes).id;



    if (data.itens?.length) {

      await ChecklistItem.bulkCreate(

        data.itens.map((item) => ({

          checklist_id: checklistId,

          descricao: normalizeDescricao(item.descricao),

          concluido: false,

          concluido_por: null,

          concluido_em: null,

        })),

        { transaction },

      );

    }



    const created = await this.findById(checklistId, transaction);

    if (!created) {

      throw new Error('Falha ao carregar checklist criado');

    }

    return created;

  }



  async findById(id: number, transaction?: Transaction): Promise<ChecklistPublic | null> {

    const row = await Checklist.findByPk(id, {

      include: [...includeItens],

      transaction,

    });

    return row ? toPublic(row as ChecklistRow) : null;

  }



  async update(

    id: number,

    data: UpdateChecklistInput,

    transaction?: Transaction,

  ): Promise<ChecklistPublic | null> {

    const row = await Checklist.findByPk(id, { transaction });

    if (!row) return null;



    if (data.nome !== undefined) {

      await row.update({ nome: data.nome.trim() }, { transaction });

    }



    return this.findById(id, transaction);

  }



  async delete(id: number): Promise<boolean> {

    const deleted = await Checklist.destroy({ where: { id } });

    return deleted > 0;

  }



  async findAndCountAll(

    filters: ListChecklistsFilters,

    offset: number,

    limit: number,

  ): Promise<{ rows: ChecklistAttributes[]; count: number }> {

    const { rows, count } = await Checklist.findAndCountAll({

      where: buildListWhere(filters),

      offset,

      limit,

      order: [

        ['nome', 'ASC'],

        ['id', 'ASC'],

      ],

    });



    return { rows: rows.map(toChecklistAttributes), count };

  }



  async findAllByEventoIdWithItens(eventoId: number): Promise<ChecklistPublic[]> {

    const rows = await Checklist.findAll({

      where: { evento_id: eventoId },

      include: [...includeItens],

      order: [

        ['nome', 'ASC'],

        ['id', 'ASC'],

      ],

    });



    return rows.map((row) => toPublic(row as ChecklistRow));

  }



  async findItensByChecklistId(checklistId: number): Promise<ChecklistItemAttributes[]> {

    const rows = await ChecklistItem.findAll({

      where: { checklist_id: checklistId },

      order: [

        ['id', 'ASC'],

      ],

    });

    return rows.map(toItemAttributes);

  }



  async findItemById(

    checklistId: number,

    itemId: number,

    transaction?: Transaction,

  ): Promise<ChecklistItemAttributes | null> {

    const row = await ChecklistItem.findOne({

      where: { id: itemId, checklist_id: checklistId },

      transaction,

    });

    return row ? toItemAttributes(row) : null;

  }



  async findItemByIdOnly(

    itemId: number,

    transaction?: Transaction,

  ): Promise<ChecklistItemAttributes | null> {

    const row = await ChecklistItem.findByPk(itemId, { transaction });

    return row ? toItemAttributes(row) : null;

  }



  async concluirItem(

    itemId: number,

    userId: number,

    concluidoEm: Date,

    transaction?: Transaction,

  ): Promise<ChecklistItemAttributes | null> {

    const row = await ChecklistItem.findByPk(itemId, { transaction });

    if (!row) return null;



    await row.update(

      {

        concluido: true,

        concluido_por: userId,

        concluido_em: concluidoEm,

      },

      { transaction },

    );



    return toItemAttributes(row);

  }



  async reabrirItem(

    itemId: number,

    transaction?: Transaction,

  ): Promise<ChecklistItemAttributes | null> {

    const row = await ChecklistItem.findByPk(itemId, { transaction });

    if (!row) return null;



    await row.update(

      {

        concluido: false,

        concluido_por: null,

        concluido_em: null,

      },

      { transaction },

    );



    return toItemAttributes(row);

  }



  async createItem(

    checklistId: number,

    data: CreateChecklistItemInput,

    transaction?: Transaction,

  ): Promise<ChecklistItemAttributes> {

    const row = await ChecklistItem.create(

      {

        checklist_id: checklistId,

        descricao: normalizeDescricao(data.descricao),

        concluido: false,

        concluido_por: null,

        concluido_em: null,

      },

      { transaction },

    );

    return toItemAttributes(row);

  }



  async updateItem(

    checklistId: number,

    itemId: number,

    data: UpdateChecklistItemInput,

    transaction?: Transaction,

  ): Promise<ChecklistItemAttributes | null> {

    const row = await ChecklistItem.findOne({

      where: { id: itemId, checklist_id: checklistId },

      transaction,

    });

    if (!row) return null;



    if (data.descricao !== undefined) {

      await row.update({ descricao: normalizeDescricao(data.descricao) }, { transaction });

    }



    return toItemAttributes(row);

  }



  async deleteItem(

    checklistId: number,

    itemId: number,

    transaction?: Transaction,

  ): Promise<boolean> {

    const deleted = await ChecklistItem.destroy({

      where: { id: itemId, checklist_id: checklistId },

      transaction,

    });

    return deleted > 0;

  }

}



export const checklistRepository = new ChecklistRepository();


