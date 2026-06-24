import sequelize from '../../../shared/config/database.js';
import { getS3BucketName } from '../../../shared/config/s3.js';
import {
  StorageFolders,
  deleteFromS3,
  uploadToS3,
  type MulterMemoryFile,
} from '../../../shared/integrations/storage/index.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import { fornecedoresPublic } from '../../fornecedores/fornecedores_public.js';
import { equipePublic } from '../../equipe/equipe_public.js';
import { DESPESA_STATUS, DESPESA_TIPO } from '../enum/index.js';
import type {
  CreateDespesaInput,
  DespesaPublic,
  ListDespesasFilters,
  UpdateDespesaInput,
} from '../interfaces/despesa_interface.js';
import { despesaRepository } from '../repositories/despesa_repository.js';
import type {
  CreateDespesaSchema,
  ListDespesasQuerySchema,
  UpdateDespesaSchema,
} from '../schemas/despesa_schema.js';
import { COMPROVANTE_ALLOWED_MIME_TYPES } from '../schemas/comprovante_schema.js';

function isS3Configured(): boolean {
  return Boolean(
    getS3BucketName() && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY,
  );
}

export class DespesaService {
  async create(data: CreateDespesaSchema): Promise<DespesaPublic> {
    await this.assertVinculosValidos(data);

    const input: CreateDespesaInput = {
      evento_id: data.evento_id ?? null,
      tipo: data.tipo,
      descricao: data.descricao,
      valor: data.valor,
      categoria_id: data.categoria_id,
      comprovante_url: data.comprovante_url,
      membro_id: data.membro_id ?? null,
      fornecedor_id: data.fornecedor_id ?? null,
    };

    return sequelize.transaction((transaction) => despesaRepository.create(input, transaction));
  }

  async list(query: ListDespesasQuerySchema): Promise<PaginatedResult<DespesaPublic>> {
    const pagination = parsePagination(query);
    const filters: ListDespesasFilters = {
      evento_id: query.evento_id,
      tipo: query.tipo,
      status: query.status,
      membro_id: query.membro_id,
      fornecedor_id: query.fornecedor_id,
    };

    const { rows, count } = await despesaRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async findById(id: number): Promise<DespesaPublic> {
    const despesa = await despesaRepository.findById(id);
    if (!despesa) {
      throw new AppError(404, 'Despesa não encontrada');
    }
    return despesa;
  }

  async update(id: number, data: UpdateDespesaSchema): Promise<DespesaPublic> {
    const current = await this.findById(id);
    this.assertEditable(current);

    if (data.status === DESPESA_STATUS.CANCELADA) {
      throw new AppError(400, 'Use PATCH /despesas/:id/cancelar para cancelar');
    }

    const updated = await sequelize.transaction((transaction) =>
      despesaRepository.update(id, data as UpdateDespesaInput, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Despesa não encontrada');
    }

    return updated;
  }

  async cancelar(id: number): Promise<DespesaPublic> {
    const current = await this.findById(id);
    if (current.status === DESPESA_STATUS.CANCELADA) {
      return current;
    }
    if (current.status === DESPESA_STATUS.PAGA) {
      throw new AppError(409, 'Despesa paga não pode ser cancelada');
    }

    const updated = await sequelize.transaction((transaction) =>
      despesaRepository.setStatus(id, DESPESA_STATUS.CANCELADA, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Despesa não encontrada');
    }

    return updated;
  }

  async uploadComprovante(id: number, file?: MulterMemoryFile): Promise<DespesaPublic> {
    if (!file) {
      throw new AppError(400, 'Arquivo é obrigatório — use campo multipart "comprovante"');
    }

    const allowedMimes = new Set<string>(COMPROVANTE_ALLOWED_MIME_TYPES);
    if (!allowedMimes.has(file.mimetype)) {
      throw new AppError(400, 'Arquivo deve ser PDF, JPEG, PNG ou WebP');
    }

    const current = await this.findById(id);
    this.assertEditable(current);

    if (!isS3Configured()) {
      throw new AppError(
        503,
        'Armazenamento S3 não configurado — defina AWS_BUCKET_NAME e credenciais AWS',
      );
    }

    const upload = await uploadToS3(file, StorageFolders.comprovantes);

    try {
      const updated = await sequelize.transaction(async (transaction) => {
        const result = await despesaRepository.update(
          id,
          { comprovante_url: upload.url },
          transaction,
        );

        if (!result) {
          throw new AppError(404, 'Despesa não encontrada');
        }

        return result;
      });

      if (current.comprovante_url) {
        try {
          await deleteFromS3(current.comprovante_url);
        } catch {
          // Substituição segue mesmo com falha na remoção do arquivo anterior.
        }
      }

      return updated;
    } catch (error) {
      try {
        await deleteFromS3(upload.url);
      } catch {
        // Rollback best-effort do upload órfão.
      }
      throw error;
    }
  }

  async pagar(id: number): Promise<DespesaPublic> {
    const current = await this.findById(id);
    if (current.status === DESPESA_STATUS.CANCELADA) {
      throw new AppError(409, 'Despesa cancelada não pode ser paga');
    }
    if (current.status === DESPESA_STATUS.PAGA) {
      return current;
    }

    const updated = await sequelize.transaction((transaction) =>
      despesaRepository.setStatus(id, DESPESA_STATUS.PAGA, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Despesa não encontrada');
    }

    return updated;
  }

  private assertEditable(despesa: DespesaPublic): void {
    if (despesa.status === DESPESA_STATUS.CANCELADA) {
      throw new AppError(409, 'Despesa cancelada não pode ser alterada');
    }
    if (despesa.status === DESPESA_STATUS.PAGA) {
      throw new AppError(409, 'Despesa paga não pode ser alterada');
    }
  }

  private async assertVinculosValidos(data: CreateDespesaSchema): Promise<void> {
    if (data.evento_id != null) {
      const evento = await eventosPublic.findByIdNullable(data.evento_id);
      if (!evento) {
        throw new AppError(404, 'Evento não encontrado');
      }
    }

    if (data.membro_id != null) {
      await equipePublic.findMembroById(data.membro_id);
    }

    if (data.fornecedor_id != null) {
      const fornecedor = await fornecedoresPublic.findByIdNullable(data.fornecedor_id);
      if (!fornecedor) {
        throw new AppError(404, 'Fornecedor não encontrado');
      }
    }

    if (data.tipo === DESPESA_TIPO.RECORRENTE && data.evento_id != null) {
      throw new AppError(409, 'Despesas recorrentes não devem ter evento_id nesta fatia');
    }
  }
}

export const despesaService = new DespesaService();
