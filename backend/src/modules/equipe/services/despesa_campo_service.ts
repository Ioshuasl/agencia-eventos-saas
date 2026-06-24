import {
  StorageFolders,
  uploadToS3,
  type MulterMemoryFile,
} from '../../../shared/integrations/storage/index.js';
import { AppError } from '../../../shared/utils/app_error.js';
import type { PaginatedResult } from '../../../shared/utils/pagination.js';
import { DESPESA_TIPO } from '../../financeiro/enum/index.js';
import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import type { DespesaPublic } from '../../financeiro/interfaces/despesa_interface.js';
import type { MembroAttributes } from '../interfaces/membro_interface.js';
import { membroRepository } from '../repositories/membro_repository.js';
import type {
  CreateDespesaCampoSchema,
  ListDespesasCampoQuerySchema,
} from '../schemas/despesa_campo_schema.js';

export class DespesaCampoService {
  async create(
    userId: number,
    data: CreateDespesaCampoSchema,
    file?: MulterMemoryFile,
  ): Promise<DespesaPublic> {
    const membro = await this.resolveMembro(userId);

    let comprovanteUrl: string | null = null;
    if (file) {
      const upload = await uploadToS3(file, StorageFolders.comprovantes);
      comprovanteUrl = upload.url;
    }

    return financeiroPublic.createDespesa({
      evento_id: data.evento_id,
      tipo: DESPESA_TIPO.EQUIPE,
      descricao: data.descricao,
      valor: data.valor,
      categoria_id: data.categoria_id ?? null,
      comprovante_url: comprovanteUrl,
      membro_id: membro.id,
      fornecedor_id: null,
    });
  }

  async list(
    userId: number,
    query: ListDespesasCampoQuerySchema,
  ): Promise<PaginatedResult<DespesaPublic>> {
    const membro = await this.resolveMembro(userId);

    return financeiroPublic.listDespesas({
      ...query,
      membro_id: membro.id,
      tipo: DESPESA_TIPO.EQUIPE,
    });
  }

  async uploadComprovante(
    userId: number,
    despesaId: number,
    file?: MulterMemoryFile,
  ): Promise<DespesaPublic> {
    const membro = await this.resolveMembro(userId);
    const despesa = await financeiroPublic.findDespesaById(despesaId);

    if (despesa.membro_id !== membro.id) {
      throw new AppError(404, 'Despesa não encontrada');
    }

    return financeiroPublic.uploadDespesaComprovante(despesaId, file);
  }

  async findByIdForMembro(userId: number, despesaId: number): Promise<DespesaPublic> {
    const membro = await this.resolveMembro(userId);
    const despesa = await financeiroPublic.findDespesaById(despesaId);

    if (despesa.membro_id !== membro.id) {
      throw new AppError(404, 'Despesa não encontrada');
    }

    return despesa;
  }

  private async resolveMembro(userId: number): Promise<MembroAttributes> {
    const membro = await membroRepository.findByUserId(userId);
    if (!membro) {
      throw new AppError(403, 'Usuário não vinculado a membro');
    }
    return membro;
  }
}

export const despesaCampoService = new DespesaCampoService();
