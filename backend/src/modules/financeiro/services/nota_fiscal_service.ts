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

import { NOTA_FISCAL_STATUS } from '../enum/index.js';

import type {

  CreateNotaFiscalInput,

  NotaFiscalAttributes,

  UpdateNotaFiscalInput,

} from '../interfaces/nota_fiscal_interface.js';

import { notaFiscalRepository } from '../repositories/nota_fiscal_repository.js';

import type {

  CreateNotaFiscalSchema,

  ListNotasFiscaisQuerySchema,

  UpdateNotaFiscalSchema,

} from '../schemas/nota_fiscal_schema.js';



const ARQUIVO_ALLOWED_MIME_TYPES = [

  'application/pdf',

  'image/jpeg',

  'image/png',

  'image/webp',

] as const;



function isS3Configured(): boolean {

  return Boolean(

    getS3BucketName() && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY,

  );

}



export class NotaFiscalService {

  async create(data: CreateNotaFiscalSchema): Promise<NotaFiscalAttributes> {

    if (data.evento_id != null) {

      await eventosPublic.findById(data.evento_id);

    }



    const input: CreateNotaFiscalInput = {

      evento_id: data.evento_id ?? null,

      tipo: data.tipo,

      numero: data.numero,

      serie: data.serie,

      valor: data.valor,

      emitida_em: data.emitida_em,

      status: data.status ?? NOTA_FISCAL_STATUS.PENDENTE,

    };



    return sequelize.transaction((transaction) => notaFiscalRepository.create(input, transaction));

  }



  async list(query: ListNotasFiscaisQuerySchema): Promise<PaginatedResult<NotaFiscalAttributes>> {

    const pagination = parsePagination(query);

    const filters = {

      evento_id: query.evento_id,

      tipo: query.tipo,

      status: query.status,

    };



    const { rows, count } = await notaFiscalRepository.findAndCountAll(

      filters,

      pagination.offset,

      pagination.limit,

    );



    return buildPaginatedResult(rows, count, pagination);

  }



  async findById(id: number): Promise<NotaFiscalAttributes> {

    const nota = await notaFiscalRepository.findById(id);

    if (!nota) {

      throw new AppError(404, 'Nota fiscal não encontrada');

    }

    return nota;

  }



  async update(id: number, data: UpdateNotaFiscalSchema): Promise<NotaFiscalAttributes> {

    await this.findById(id);



    if (data.evento_id != null) {

      await eventosPublic.findById(data.evento_id);

    }



    const input: UpdateNotaFiscalInput = {

      evento_id: data.evento_id,

      tipo: data.tipo,

      numero: data.numero,

      serie: data.serie,

      valor: data.valor,

      emitida_em: data.emitida_em,

      status: data.status,

    };



    const updated = await sequelize.transaction((transaction) =>

      notaFiscalRepository.update(id, input, transaction),

    );



    if (!updated) {

      throw new AppError(404, 'Nota fiscal não encontrada');

    }



    return updated;

  }



  async delete(id: number): Promise<void> {

    const current = await this.findById(id);



    const deleted = await sequelize.transaction(async (transaction) => {

      const ok = await notaFiscalRepository.delete(id, transaction);

      if (ok && current.arquivo_url) {

        try {

          await deleteFromS3(current.arquivo_url);

        } catch {

          // Falha ao remover arquivo não impede exclusão do registro.

        }

      }

      return ok;

    });



    if (!deleted) {

      throw new AppError(404, 'Nota fiscal não encontrada');

    }

  }



  async assertBelongsToEvento(notaId: number, eventoId: number): Promise<NotaFiscalAttributes> {
    const nota = await notaFiscalRepository.findById(notaId);
    if (!nota || nota.evento_id !== eventoId) {
      throw new AppError(404, 'Nota fiscal não encontrada');
    }
    return nota;
  }

  async listByEvento(
    eventoId: number,
    query: Omit<ListNotasFiscaisQuerySchema, 'evento_id'>,
  ): Promise<PaginatedResult<NotaFiscalAttributes>> {
    return this.list({ ...query, evento_id: eventoId });
  }

  async createForEvento(
    eventoId: number,
    data: Omit<CreateNotaFiscalSchema, 'evento_id'>,
  ): Promise<NotaFiscalAttributes> {
    await eventosPublic.findById(eventoId);
    return this.create({ ...data, evento_id: eventoId });
  }

  async findByIdForEvento(notaId: number, eventoId: number): Promise<NotaFiscalAttributes> {
    return this.assertBelongsToEvento(notaId, eventoId);
  }

  async updateForEvento(
    notaId: number,
    eventoId: number,
    data: UpdateNotaFiscalSchema,
  ): Promise<NotaFiscalAttributes> {
    await this.assertBelongsToEvento(notaId, eventoId);

    if (data.evento_id !== undefined && data.evento_id !== eventoId) {
      throw new AppError(400, 'Não é permitido alterar o evento da nota fiscal por esta rota');
    }

    const { evento_id: _ignored, ...rest } = data;
    return this.update(notaId, { ...rest, evento_id: eventoId });
  }

  async deleteForEvento(notaId: number, eventoId: number): Promise<void> {
    await this.assertBelongsToEvento(notaId, eventoId);
    return this.delete(notaId);
  }

  async uploadArquivoForEvento(
    notaId: number,
    eventoId: number,
    file?: MulterMemoryFile,
  ): Promise<NotaFiscalAttributes> {
    await this.assertBelongsToEvento(notaId, eventoId);
    return this.uploadArquivo(notaId, file);
  }

  async uploadArquivo(id: number, file?: MulterMemoryFile): Promise<NotaFiscalAttributes> {

    if (!isS3Configured()) {

      throw new AppError(

        503,

        'Armazenamento S3 não configurado — defina AWS_BUCKET_NAME e credenciais AWS',

      );

    }



    if (!file) {

      throw new AppError(400, 'Arquivo é obrigatório — use campo multipart "arquivo"');

    }



    const allowedMimes = new Set<string>(ARQUIVO_ALLOWED_MIME_TYPES);

    if (!allowedMimes.has(file.mimetype)) {

      throw new AppError(400, 'Arquivo deve ser PDF, JPEG, PNG ou WebP');

    }



    const current = await this.findById(id);

    const upload = await uploadToS3(file, StorageFolders.notasFiscais);



    try {

      const updated = await sequelize.transaction(async (transaction) => {

        const result = await notaFiscalRepository.update(

          id,

          { arquivo_url: upload.url },

          transaction,

        );

        if (!result) {

          throw new AppError(404, 'Nota fiscal não encontrada');

        }

        return result;

      });



      if (current.arquivo_url) {

        try {

          await deleteFromS3(current.arquivo_url);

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

}



export const notaFiscalService = new NotaFiscalService();

