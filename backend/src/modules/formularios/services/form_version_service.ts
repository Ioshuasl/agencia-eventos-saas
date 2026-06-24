import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { equipePublic } from '../../equipe/equipe_public.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import { FORM_VERSION_CONTEXTO_TIPO } from '../enum/index.js';
import type {
  CreateFormVersionInput,
  FormVersionPublic,
  UpdateFormVersionInput,
} from '../interfaces/form_version_interface.js';
import { formVersionRepository } from '../repositories/form_version_repository.js';
import { formTemplateService } from './form_template_service.js';

export class FormVersionService {
  async list(templateId: number): Promise<FormVersionPublic[]> {
    await formTemplateService.findById(templateId);
    return formVersionRepository.findByTemplateId(templateId);
  }

  async findById(templateId: number, id: number): Promise<FormVersionPublic> {
    await formTemplateService.findById(templateId);
    const version = await formVersionRepository.findById(id, templateId);
    if (!version) {
      throw new AppError(404, 'Versão de formulário não encontrada');
    }
    return version;
  }

  async findByIdOnly(id: number): Promise<FormVersionPublic> {
    const version = await formVersionRepository.findByIdOnly(id);
    if (!version) {
      throw new AppError(404, 'Versão de formulário não encontrada');
    }
    return version;
  }

  async create(templateId: number, data: CreateFormVersionInput = {}): Promise<FormVersionPublic> {
    const template = await formTemplateService.findById(templateId);

    if (data.contexto_tipo !== undefined) {
      await this.assertContextoRefValido(data.contexto_tipo, data.contexto_ref!);
    }

    return sequelize.transaction(async (transaction) => {
      const latest = await formVersionRepository.findLatestByTemplateId(templateId, transaction);
      const sourceFields = latest
        ? formVersionRepository.mapVersionFields(latest)
        : formVersionRepository.mapTemplateFields(template.campos);

      return formVersionRepository.create(templateId, data, sourceFields, transaction);
    });
  }

  async update(
    templateId: number,
    id: number,
    data: UpdateFormVersionInput,
  ): Promise<FormVersionPublic> {
    await formTemplateService.findById(templateId);
    const current = await this.findById(templateId, id);
    await this.assertEditable(current);

    if (data.contexto_tipo !== undefined && data.contexto_tipo !== null) {
      await this.assertContextoRefValido(data.contexto_tipo, data.contexto_ref!);
    }

    const updated = await formVersionRepository.update(id, templateId, data);
    if (!updated) {
      throw new AppError(404, 'Versão de formulário não encontrada');
    }
    return updated;
  }

  async publicar(templateId: number, id: number): Promise<FormVersionPublic> {
    await formTemplateService.findById(templateId);
    const current = await this.findById(templateId, id);

    if (current.bloqueada) {
      throw new AppError(409, 'Versão já publicada ou em uso');
    }

    const updated = await formVersionRepository.setBloqueada(id, templateId);
    if (!updated) {
      throw new AppError(404, 'Versão de formulário não encontrada');
    }
    return updated;
  }

  async delete(templateId: number, id: number): Promise<void> {
    await formTemplateService.findById(templateId);
    const current = await this.findById(templateId, id);
    await this.assertEditable(current);

    const deleted = await formVersionRepository.delete(id, templateId);
    if (!deleted) {
      throw new AppError(404, 'Versão de formulário não encontrada');
    }
  }

  private async assertEditable(version: FormVersionPublic): Promise<void> {
    if (version.bloqueada) {
      throw new AppError(409, 'Versão bloqueada — imutável após uso ou publicação');
    }

    const responses = await formVersionRepository.countFormResponses(version.id);
    if (responses > 0) {
      throw new AppError(409, 'Versão em uso — possui respostas vinculadas');
    }
  }

  private async assertContextoRefValido(
    contextoTipo: (typeof FORM_VERSION_CONTEXTO_TIPO)[keyof typeof FORM_VERSION_CONTEXTO_TIPO],
    contextoRef: number,
  ): Promise<void> {
    switch (contextoTipo) {
      case FORM_VERSION_CONTEXTO_TIPO.EVENTO:
        await eventosPublic.findById(contextoRef);
        break;
      case FORM_VERSION_CONTEXTO_TIPO.DIARIA:
        await equipePublic.findDiariaById(contextoRef);
        break;
      case FORM_VERSION_CONTEXTO_TIPO.TIPO_PONTO:
        break;
      default:
        break;
    }
  }
}

export const formVersionService = new FormVersionService();
