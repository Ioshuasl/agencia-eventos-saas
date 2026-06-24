import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type { FormFieldInput } from '../interfaces/form_field_interface.js';
import type {
  DuplicarFormularioInput,
  InstanciarFormularioInput,
} from '../interfaces/duplicar_formulario_interface.js';
import type {
  CreateFormTemplateInput,
  FormTemplateAttributes,
  FormTemplatePublic,
  ListFormTemplatesFilters,
  UpdateFormTemplateInput,
} from '../interfaces/form_template_interface.js';
import { formTemplateRepository } from '../repositories/form_template_repository.js';
import { formVersionRepository } from '../repositories/form_version_repository.js';
import type { ListFormTemplatesQuerySchema } from '../schemas/create_form_template_schema.js';

export class FormTemplateService {
  async create(data: CreateFormTemplateInput): Promise<FormTemplatePublic> {
    this.assertCamposValidos(data.campos);

    return sequelize.transaction((transaction) =>
      formTemplateRepository.create(data, transaction),
    );
  }

  async findById(id: number): Promise<FormTemplatePublic> {
    const template = await formTemplateRepository.findById(id);
    if (!template) {
      throw new AppError(404, 'Template de formulário não encontrado');
    }
    return template;
  }

  async list(
    query: ListFormTemplatesQuerySchema,
  ): Promise<PaginatedResult<FormTemplateAttributes>> {
    const pagination = parsePagination(query);
    const filters: ListFormTemplatesFilters = {
      search: query.q,
      ativo: query.ativo,
    };

    const { rows, count } = await formTemplateRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async update(id: number, data: UpdateFormTemplateInput): Promise<FormTemplatePublic> {
    if (data.campos !== undefined) {
      this.assertCamposValidos(data.campos);
    }

    const updated = await sequelize.transaction((transaction) =>
      formTemplateRepository.update(id, data, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Template de formulário não encontrado');
    }
    return updated;
  }

  async delete(id: number): Promise<void> {
    const template = await formTemplateRepository.findById(id);
    if (!template) {
      throw new AppError(404, 'Template de formulário não encontrado');
    }

    await formTemplateRepository.delete(id);
  }

  async duplicar(id: number, data: DuplicarFormularioInput = {}): Promise<FormTemplatePublic> {
    await this.findById(id);

    const duplicated = await sequelize.transaction((transaction) =>
      formTemplateRepository.duplicateFrom(
        id,
        { nome: data.nome, nomeSuffix: ' (cópia)' },
        transaction,
      ),
    );

    if (!duplicated) {
      throw new AppError(404, 'Template de formulário não encontrado');
    }
    return duplicated;
  }

  async instanciar(id: number, data: InstanciarFormularioInput = {}): Promise<FormTemplatePublic> {
    await this.findById(id);

    const instanced = await sequelize.transaction(async (transaction) => {
      const template = await formTemplateRepository.duplicateFrom(
        id,
        { nome: data.nome, nomeSuffix: ' (instância)' },
        transaction,
      );
      if (!template) return null;

      const sourceFields = formVersionRepository.mapTemplateFields(template.campos);
      await formVersionRepository.create(template.id, {}, sourceFields, transaction);

      return template;
    });

    if (!instanced) {
      throw new AppError(404, 'Template de formulário não encontrado');
    }
    return instanced;
  }

  private assertCamposValidos(campos?: FormFieldInput[]): void {
    if (!campos?.length) return;

    const ordens = new Set<number>();
    for (const campo of campos) {
      if (ordens.has(campo.ordem)) {
        throw new AppError(409, 'Ordem duplicada entre campos do template');
      }
      ordens.add(campo.ordem);
    }
  }
}

export const formTemplateService = new FormTemplateService();
