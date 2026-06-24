import { Op, type Transaction, type WhereOptions } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import {
  FORMULARIO_PADRAO_CATALOG,
  type FormularioPadraoTipo,
} from '../catalog/formulario_padrao_catalog.js';
import type { FormTemplateTipo } from '../enum/index.js';
import type { FormFieldInput } from '../interfaces/form_field_interface.js';
import type {
  CreateFormTemplateInput,
  FormTemplateAttributes,
  FormTemplatePublic,
  ListFormTemplatesFilters,
  UpdateFormTemplateInput,
} from '../interfaces/form_template_interface.js';
import { FormField } from '../models/form_field_model.js';
import { FormTemplate } from '../models/form_template_model.js';

type FormTemplateRow = InstanceType<typeof FormTemplate> & {
  campos?: InstanceType<typeof FormField>[];
};

const includeCampos = [{ model: FormField, as: 'campos', required: false }] as const;

function toTemplateAttributes(row: InstanceType<typeof FormTemplate>): FormTemplateAttributes {
  return row.get({ plain: true }) as FormTemplateAttributes;
}

function toPublic(row: FormTemplateRow): FormTemplatePublic {
  const base = toTemplateAttributes(row);
  const campos = (row.campos ?? [])
    .map((field) => field.get({ plain: true }))
    .sort((a, b) => a.ordem - b.ordem);
  return { ...base, campos };
}

function normalizeFieldInput(field: FormFieldInput): FormFieldInput {
  return {
    label: field.label.trim(),
    tipo: field.tipo,
    obrigatorio: field.obrigatorio ?? false,
    ordem: field.ordem,
  };
}

function buildListWhere(filters: ListFormTemplatesFilters): WhereOptions {
  const conditions: WhereOptions[] = [];

  if (filters.ativo !== undefined) {
    conditions.push({ ativo: filters.ativo });
  }

  if (filters.search) {
    const term = `%${filters.search.trim().toLowerCase()}%`;
    conditions.push(
      sequelize.where(sequelize.fn('lower', sequelize.col('nome')), { [Op.like]: term }),
    );
  }

  if (conditions.length === 0) return {};
  return { [Op.and]: conditions };
}

async function syncCampos(
  templateId: number,
  campos: FormFieldInput[],
  transaction: Transaction,
): Promise<void> {
  await FormField.destroy({ where: { template_id: templateId }, transaction });

  if (campos.length === 0) return;

  await FormField.bulkCreate(
    campos.map((field) => ({
      template_id: templateId,
      ...normalizeFieldInput(field),
    })),
    { transaction },
  );
}

export class FormTemplateRepository {
  async create(data: CreateFormTemplateInput, transaction: Transaction): Promise<FormTemplatePublic> {
    const template = await FormTemplate.create(
      {
        nome: data.nome.trim(),
        tipo: data.tipo,
        ativo: data.ativo ?? true,
      },
      { transaction },
    );

    const templateId = (template.get({ plain: true }) as FormTemplateAttributes).id;

    if (data.campos?.length) {
      await FormField.bulkCreate(
        data.campos.map((field) => ({
          template_id: templateId,
          ...normalizeFieldInput(field),
        })),
        { transaction },
      );
    }

    const created = await this.findById(templateId, transaction);
    if (!created) {
      throw new Error('Falha ao carregar template criado');
    }
    return created;
  }

  async findById(id: number, transaction?: Transaction): Promise<FormTemplatePublic | null> {
    const row = await FormTemplate.findByPk(id, {
      include: [...includeCampos],
      transaction,
    });
    return row ? toPublic(row as FormTemplateRow) : null;
  }

  async update(
    id: number,
    data: UpdateFormTemplateInput,
    transaction: Transaction,
  ): Promise<FormTemplatePublic | null> {
    const row = await FormTemplate.findByPk(id, { transaction });
    if (!row) return null;

    const payload: Partial<FormTemplateAttributes> = {};
    if (data.nome !== undefined) payload.nome = data.nome.trim();
    if (data.tipo !== undefined) payload.tipo = data.tipo;
    if (data.ativo !== undefined) payload.ativo = data.ativo;

    if (Object.keys(payload).length > 0) {
      await row.update(payload, { transaction });
    }

    if (data.campos !== undefined) {
      await syncCampos(id, data.campos, transaction);
    }

    return this.findById(id, transaction);
  }

  async delete(id: number): Promise<boolean> {
    const deleted = await FormTemplate.destroy({ where: { id } });
    return deleted > 0;
  }

  async findPadraoByTipo(tipo: FormularioPadraoTipo): Promise<FormTemplatePublic | null> {
    const catalogEntry = FORMULARIO_PADRAO_CATALOG.find((entry) => entry.tipo === tipo);
    if (!catalogEntry) return null;

    const row = await FormTemplate.findOne({
      where: {
        nome: catalogEntry.nome,
        tipo: catalogEntry.tipo,
      },
      include: [...includeCampos],
    });

    return row ? toPublic(row as FormTemplateRow) : null;
  }

  async findAllPadroes(): Promise<FormTemplatePublic[]> {
    const results: FormTemplatePublic[] = [];

    for (const entry of FORMULARIO_PADRAO_CATALOG) {
      const padrao = await this.findPadraoByTipo(entry.tipo);
      if (padrao) {
        results.push(padrao);
      }
    }

    return results;
  }

  async duplicateFrom(
    sourceId: number,
    options: { nome?: string; nomeSuffix?: string; tipo?: FormTemplateTipo },
    transaction: Transaction,
  ): Promise<FormTemplatePublic | null> {
    const source = await this.findById(sourceId, transaction);
    if (!source) return null;

    const suffix = options.nomeSuffix ?? ' (cópia)';
    const nome = options.nome?.trim() || `${source.nome}${suffix}`;

    return this.create(
      {
        nome,
        tipo: options.tipo ?? source.tipo,
        ativo: source.ativo,
        campos: source.campos.map((field) => ({
          label: field.label,
          tipo: field.tipo,
          obrigatorio: field.obrigatorio,
          ordem: field.ordem,
        })),
      },
      transaction,
    );
  }

  async findAndCountAll(
    filters: ListFormTemplatesFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: FormTemplateAttributes[]; count: number }> {
    const { rows, count } = await FormTemplate.findAndCountAll({
      where: buildListWhere(filters),
      offset,
      limit,
      order: [
        ['nome', 'ASC'],
        ['id', 'ASC'],
      ],
    });

    return { rows: rows.map(toTemplateAttributes), count };
  }
}

export const formTemplateRepository = new FormTemplateRepository();
