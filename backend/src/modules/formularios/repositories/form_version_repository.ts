import { Op, type Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { FormFieldAttributes } from '../interfaces/form_field_interface.js';
import type {
  CreateFormVersionInput,
  FormVersionAttributes,
  FormVersionFieldInput,
  FormVersionPublic,
  FormVersionPublishedContext,
  UpdateFormVersionInput,
} from '../interfaces/form_version_interface.js';
import type { FormVersionContextoTipo } from '../enum/index.js';
import { FormTemplate } from '../models/form_template_model.js';
import { FormVersionField } from '../models/form_version_field_model.js';
import { FormVersion } from '../models/form_version_model.js';

type FormVersionRow = InstanceType<typeof FormVersion> & {
  campos?: InstanceType<typeof FormVersionField>[];
  template?: InstanceType<typeof FormTemplate>;
};

const includeCampos = [{ model: FormVersionField, as: 'campos', required: false }] as const;

function toPublic(row: FormVersionRow): FormVersionPublic {
  const base = row.get({ plain: true }) as FormVersionPublic;
  const campos = (row.campos ?? [])
    .map((field) => field.get({ plain: true }))
    .sort((a, b) => a.ordem - b.ordem);
  return { ...base, campos };
}

function toPublishedContext(row: FormVersionRow): FormVersionPublishedContext {
  const base = row.get({ plain: true }) as FormVersionAttributes;
  const template = row.template?.get({ plain: true }) as
    | { id: number; nome: string; tipo: FormVersionPublishedContext['template']['tipo'] }
    | undefined;

  if (!template) {
    throw new Error('Versão publicada sem template associado');
  }

  return {
    id: base.id,
    template_id: base.template_id,
    versao: base.versao,
    contexto_tipo: base.contexto_tipo,
    contexto_ref: base.contexto_ref,
    bloqueada: base.bloqueada,
    criado_em: base.criado_em,
    template,
  };
}

function normalizeFieldInput(field: FormVersionFieldInput): FormVersionFieldInput {
  return {
    label: field.label.trim(),
    tipo: field.tipo,
    obrigatorio: field.obrigatorio ?? false,
    ordem: field.ordem,
  };
}

function mapTemplateFields(campos: FormFieldAttributes[]): FormVersionFieldInput[] {
  return campos.map((field) => ({
    label: field.label,
    tipo: field.tipo,
    obrigatorio: field.obrigatorio,
    ordem: field.ordem,
  }));
}

export class FormVersionRepository {
  async findMaxVersao(templateId: number, transaction?: Transaction): Promise<number> {
    const max = (await FormVersion.max('versao', {
      where: { template_id: templateId },
      transaction,
    })) as number | null;
    return max ?? 0;
  }

  async findLatestByTemplateId(
    templateId: number,
    transaction?: Transaction,
  ): Promise<FormVersionPublic | null> {
    const row = await FormVersion.findOne({
      where: { template_id: templateId },
      include: [...includeCampos],
      order: [['versao', 'DESC']],
      transaction,
    });
    return row ? toPublic(row as FormVersionRow) : null;
  }

  async findByTemplateId(templateId: number): Promise<FormVersionPublic[]> {
    const rows = await FormVersion.findAll({
      where: { template_id: templateId },
      include: [...includeCampos],
      order: [
        ['versao', 'DESC'],
        ['id', 'DESC'],
      ],
    });
    return rows.map((row) => toPublic(row as FormVersionRow));
  }

  async findById(
    id: number,
    templateId: number,
    transaction?: Transaction,
  ): Promise<FormVersionPublic | null> {
    const row = await FormVersion.findOne({
      where: { id, template_id: templateId },
      include: [...includeCampos],
      transaction,
    });
    return row ? toPublic(row as FormVersionRow) : null;
  }

  async findByIdOnly(id: number, transaction?: Transaction): Promise<FormVersionPublic | null> {
    const row = await FormVersion.findByPk(id, {
      include: [...includeCampos],
      transaction,
    });
    return row ? toPublic(row as FormVersionRow) : null;
  }

  async create(
    templateId: number,
    data: CreateFormVersionInput,
    sourceFields: FormVersionFieldInput[],
    transaction: Transaction,
  ): Promise<FormVersionPublic> {
    const versao = (await this.findMaxVersao(templateId, transaction)) + 1;

    const version = await FormVersion.create(
      {
        template_id: templateId,
        versao,
        contexto_tipo: data.contexto_tipo ?? null,
        contexto_ref: data.contexto_ref ?? null,
        bloqueada: false,
      },
      { transaction },
    );

    const versionId = (version.get({ plain: true }) as FormVersionPublic).id;

    if (sourceFields.length > 0) {
      await FormVersionField.bulkCreate(
        sourceFields.map((field) => ({
          form_version_id: versionId,
          ...normalizeFieldInput(field),
        })),
        { transaction },
      );
    }

    const created = await this.findById(versionId, templateId, transaction);
    if (!created) {
      throw new Error('Falha ao carregar versão criada');
    }
    return created;
  }

  async update(
    id: number,
    templateId: number,
    data: UpdateFormVersionInput,
    transaction?: Transaction,
  ): Promise<FormVersionPublic | null> {
    const row = await FormVersion.findOne({
      where: { id, template_id: templateId },
      transaction,
    });
    if (!row) return null;

    const payload: Partial<FormVersionPublic> = {};
    if (data.contexto_tipo !== undefined) payload.contexto_tipo = data.contexto_tipo;
    if (data.contexto_ref !== undefined) payload.contexto_ref = data.contexto_ref;

    if (Object.keys(payload).length > 0) {
      await row.update(payload, { transaction });
    }

    return this.findById(id, templateId, transaction);
  }

  async setBloqueada(
    id: number,
    templateId: number,
    transaction?: Transaction,
  ): Promise<FormVersionPublic | null> {
    const row = await FormVersion.findOne({
      where: { id, template_id: templateId },
      transaction,
    });
    if (!row) return null;

    await row.update({ bloqueada: true }, { transaction });
    return this.findById(id, templateId, transaction);
  }

  async delete(id: number, templateId: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await FormVersion.destroy({
      where: { id, template_id: templateId },
      transaction,
    });
    return deleted > 0;
  }

  async countFormResponses(formVersionId: number): Promise<number> {
    const [result] = (await sequelize.query(
      `SELECT COUNT(*)::int AS total
       FROM information_schema.tables t
       WHERE t.table_schema = 'public' AND t.table_name = 'form_responses'`,
    )) as [{ total: number }[], unknown];

    if (!result[0]?.total) {
      return 0;
    }

    const [rows] = (await sequelize.query(
      'SELECT COUNT(*)::int AS total FROM form_responses WHERE form_version_id = :formVersionId',
      { replacements: { formVersionId } },
    )) as [{ total: number }[], unknown];

    return rows[0]?.total ?? 0;
  }

  async findPublishedByContextos(
    contexts: Array<{ contexto_tipo: FormVersionContextoTipo; contexto_ref: number }>,
  ): Promise<FormVersionPublishedContext[]> {
    if (contexts.length === 0) {
      return [];
    }

    const rows = await FormVersion.findAll({
      where: {
        bloqueada: true,
        [Op.or]: contexts.map((context) => ({
          contexto_tipo: context.contexto_tipo,
          contexto_ref: context.contexto_ref,
        })),
      },
      include: [{ model: FormTemplate, as: 'template', required: true }],
      order: [
        ['template_id', 'ASC'],
        ['versao', 'DESC'],
      ],
    });

    const seen = new Set<number>();
    const unique: FormVersionPublishedContext[] = [];

    for (const row of rows) {
      const version = toPublishedContext(row as FormVersionRow);
      if (seen.has(version.template_id)) {
        continue;
      }
      seen.add(version.template_id);
      unique.push(version);
    }

    return unique;
  }

  mapTemplateFields(campos: FormFieldAttributes[]): FormVersionFieldInput[] {
    return mapTemplateFields(campos);
  }

  mapVersionFields(version: FormVersionPublic): FormVersionFieldInput[] {
    return version.campos.map((field) => ({
      label: field.label,
      tipo: field.tipo,
      obrigatorio: field.obrigatorio,
      ordem: field.ordem,
    }));
  }
}

export const formVersionRepository = new FormVersionRepository();
