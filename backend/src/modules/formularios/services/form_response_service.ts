import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import type { FormResponseDetail, SubmitFormResponseInput } from '../interfaces/form_response_interface.js';
import type { FormFieldTipo } from '../enum/index.js';
import { equipePublic } from '../../equipe/equipe_public.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import { formResponseRepository } from '../repositories/form_response_repository.js';
import { formVersionRepository } from '../repositories/form_version_repository.js';
import { formResponseQueryService } from './form_response_query_service.js';

export class FormResponseService {
  async submit(userId: number, data: SubmitFormResponseInput): Promise<FormResponseDetail> {
    await eventosPublic.findById(data.evento_id);

    if (data.ponto_id != null && data.diaria_id == null) {
      throw new AppError(400, 'diaria_id é obrigatório quando ponto_id é informado');
    }

    if (data.ponto_id != null && data.diaria_id != null) {
      await equipePublic.assertPontoForResponse(data.ponto_id, data.diaria_id);
    }

    const version = await formVersionRepository.findByIdOnly(data.form_version_id);
    if (!version) {
      throw new AppError(404, 'Versão de formulário não encontrada');
    }

    if (!version.bloqueada) {
      throw new AppError(409, 'Versão não publicada — publique antes de enviar respostas');
    }

    const fieldMap = new Map(version.campos.map((field) => [field.id, field]));
    const seenFields = new Set<number>();

    for (const item of data.itens) {
      if (seenFields.has(item.field_id)) {
        throw new AppError(400, `Campo duplicado na resposta: ${item.field_id}`);
      }
      seenFields.add(item.field_id);

      const field = fieldMap.get(item.field_id);
      if (!field) {
        throw new AppError(400, `Campo ${item.field_id} não pertence à versão informada`);
      }

      if (field.obrigatorio && !this.hasValue(item)) {
        throw new AppError(400, `Campo obrigatório não preenchido: ${field.label}`);
      }

      this.assertValueMatchesTipo(field.tipo, item, field.label);
    }

    for (const field of version.campos) {
      if (field.obrigatorio && !seenFields.has(field.id)) {
        throw new AppError(400, `Campo obrigatório ausente: ${field.label}`);
      }
    }

    const row = await sequelize.transaction((transaction) =>
      formResponseRepository.createWithItems(
        {
          form_version_id: data.form_version_id,
          evento_id: data.evento_id,
          diaria_id: data.diaria_id ?? null,
          ponto_id: data.ponto_id ?? null,
          user_id: userId,
        },
        data.itens,
        transaction,
      ),
    );

    return formResponseQueryService.toDetail(row);
  }

  async update(_userId: number, id: number, _data: SubmitFormResponseInput): Promise<FormResponseDetail> {
    const existing = await formResponseRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'Resposta de formulário não encontrada');
    }

    throw new AppError(409, 'Resposta já enviada e não pode ser editada');
  }

  private hasValue(item: import('../interfaces/form_response_interface.js').FormResponseItemInput): boolean {
    return (
      item.valor_texto != null ||
      item.valor_numero != null ||
      item.valor_data != null ||
      item.valor_booleano != null ||
      item.valor_imagem_url != null
    );
  }

  private assertValueMatchesTipo(
    tipo: FormFieldTipo,
    item: import('../interfaces/form_response_interface.js').FormResponseItemInput,
    label: string,
  ): void {
    switch (tipo) {
      case 'texto':
      case 'selecao':
        if (item.valor_texto == null) {
          throw new AppError(400, `Campo "${label}" exige valor_texto`);
        }
        break;
      case 'numero':
        if (item.valor_numero == null) {
          throw new AppError(400, `Campo "${label}" exige valor_numero`);
        }
        break;
      case 'data':
        if (item.valor_data == null) {
          throw new AppError(400, `Campo "${label}" exige valor_data`);
        }
        break;
      case 'checkbox':
        if (item.valor_booleano == null) {
          throw new AppError(400, `Campo "${label}" exige valor_booleano`);
        }
        break;
      case 'imagem':
        if (item.valor_imagem_url == null) {
          throw new AppError(400, `Campo "${label}" exige valor_imagem_url`);
        }
        break;
      default:
        break;
    }
  }
}

export const formResponseService = new FormResponseService();
