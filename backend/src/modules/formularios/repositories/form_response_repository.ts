import { Op, type Transaction, type WhereOptions } from 'sequelize';
import type {
  FormResponseAttributes,
  FormResponseItemInput,
  ListFormResponsesFilters,
} from '../interfaces/form_response_interface.js';
import { FormTemplate } from '../models/form_template_model.js';
import { FormResponseItem } from '../models/form_response_item_model.js';
import { FormResponse } from '../models/form_response_model.js';
import { FormVersionField } from '../models/form_version_field_model.js';
import { FormVersion } from '../models/form_version_model.js';

type FormResponseRow = InstanceType<typeof FormResponse> & {
  versao?: InstanceType<typeof FormVersion> & {
    template?: InstanceType<typeof FormTemplate>;
  };
  itens?: (InstanceType<typeof FormResponseItem> & {
    campo?: InstanceType<typeof FormVersionField>;
  })[];
};

const detailInclude = [
  {
    model: FormVersion,
    as: 'versao',
    required: true,
    include: [{ model: FormTemplate, as: 'template', required: true }],
  },
  {
    model: FormResponseItem,
    as: 'itens',
    required: false,
    include: [{ model: FormVersionField, as: 'campo', required: false }],
  },
];

function buildWhere(filters: ListFormResponsesFilters): WhereOptions<FormResponseAttributes> {
  const where: WhereOptions<FormResponseAttributes> = {};

  if (filters.evento_id != null) where.evento_id = filters.evento_id;
  if (filters.user_id != null) where.user_id = filters.user_id;
  if (filters.diaria_id != null) where.diaria_id = filters.diaria_id;

  if (filters.data_inicio || filters.data_fim) {
    where.enviado_em = {
      ...(filters.data_inicio ? { [Op.gte]: new Date(`${filters.data_inicio}T00:00:00.000Z`) } : {}),
      ...(filters.data_fim ? { [Op.lte]: new Date(`${filters.data_fim}T23:59:59.999Z`) } : {}),
    };
  }

  return where;
}

export class FormResponseRepository {
  async createWithItems(
    data: Omit<FormResponseAttributes, 'id' | 'enviado_em'>,
    itens: FormResponseItemInput[],
    transaction: Transaction,
  ): Promise<FormResponseRow> {
    const response = await FormResponse.create(data, { transaction });
    await FormResponseItem.bulkCreate(
      itens.map((item) => ({ ...item, response_id: response.get('id') as number })),
      { transaction },
    );
    const row = await FormResponse.findByPk(response.get('id') as number, {
      include: detailInclude,
      transaction,
    });
    return row as FormResponseRow;
  }

  async findAndCountAll(
    filters: ListFormResponsesFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: FormResponseRow[]; count: number }> {
    const templateWhere =
      filters.template_tipo != null ? { tipo: filters.template_tipo } : undefined;

    const { rows, count } = await FormResponse.findAndCountAll({
      where: buildWhere(filters),
      include: [
        {
          model: FormVersion,
          as: 'versao',
          required: true,
          include: [
            {
              model: FormTemplate,
              as: 'template',
              required: true,
              where: templateWhere,
            },
          ],
        },
      ],
      order: [['enviado_em', 'DESC']],
      offset,
      limit,
      distinct: true,
    });

    return { rows: rows as FormResponseRow[], count };
  }

  async findAllForGrouping(filters: ListFormResponsesFilters): Promise<FormResponseRow[]> {
    const templateWhere =
      filters.template_tipo != null ? { tipo: filters.template_tipo } : undefined;

    const rows = await FormResponse.findAll({
      where: buildWhere(filters),
      include: [
        {
          model: FormVersion,
          as: 'versao',
          required: true,
          include: [
            {
              model: FormTemplate,
              as: 'template',
              required: true,
              where: templateWhere,
            },
          ],
        },
      ],
      order: [
        ['diaria_id', 'ASC'],
        ['enviado_em', 'DESC'],
      ],
    });

    return rows as FormResponseRow[];
  }

  async findById(id: number): Promise<FormResponseRow | null> {
    const row = await FormResponse.findByPk(id, { include: detailInclude });
    return row as FormResponseRow | null;
  }

  async findAllWithDetails(filters: ListFormResponsesFilters): Promise<FormResponseRow[]> {
    const templateWhere =
      filters.template_tipo != null ? { tipo: filters.template_tipo } : undefined;

    const rows = await FormResponse.findAll({
      where: buildWhere(filters),
      include: detailInclude.map((include) => {
        if (include.as !== 'versao') return include;
        return {
          ...include,
          include: [
            {
              model: FormTemplate,
              as: 'template',
              required: true,
              where: templateWhere,
            },
          ],
        };
      }),
      order: [['enviado_em', 'DESC']],
    });

    return rows as FormResponseRow[];
  }

  async findSubmittedVersionIdsByDiariaAndUser(
    diariaId: number,
    userId: number,
  ): Promise<number[]> {
    const rows = await FormResponse.findAll({
      attributes: ['form_version_id'],
      where: { diaria_id: diariaId, user_id: userId },
      group: ['form_version_id'],
    });

    return rows.map((row) => row.get('form_version_id') as number);
  }
}

export const formResponseRepository = new FormResponseRepository();
