import {
  StorageFolders,
  deleteFromS3,
  uploadToS3,
  type MulterMemoryFile,
} from '../../../shared/integrations/storage/index.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  MEMBRO_FOTO_MIN_POR_TIPO,
  MEMBRO_FOTO_TIPO,
  PROMOTORA_FUNCAO_NOME,
  type MembroFotoTipo,
} from '../enum/membro_foto_tipo_enum.js';
import type {
  CadastroMembroFotoFiles,
  MembroFotoAttributes,
} from '../interfaces/membro_foto_interface.js';
import { funcaoRepository } from '../repositories/funcao_repository.js';
import { membroFotoRepository } from '../repositories/membro_foto_repository.js';
import { membroRepository } from '../repositories/membro_repository.js';
import type { CreateMembroFotoSchema, ListMembroFotosQuerySchema } from '../schemas/membro_foto_schema.js';

function buildMembroFotoFolder(membroId: number, tipo: MembroFotoTipo): string {
  const subfolder = tipo === MEMBRO_FOTO_TIPO.ROSTO ? 'rosto' : 'corpo-inteiro';
  return `${StorageFolders.membrosCadastro}/${membroId}/${subfolder}`;
}

function wrapS3Error(err: unknown): AppError {
  if (err instanceof Error && err.message.includes('S3')) {
    return new AppError(503, err.message);
  }
  throw err;
}

export class MembroFotoService {
  async isPromotoraFuncao(funcaoPadraoId: number | null | undefined): Promise<boolean> {
    if (funcaoPadraoId == null) return false;
    const funcao = await funcaoRepository.findById(funcaoPadraoId);
    if (!funcao) return false;
    return funcao.nome.trim().toLowerCase() === PROMOTORA_FUNCAO_NOME.toLowerCase();
  }

  assertMinCadastroFiles(files: CadastroMembroFotoFiles | undefined): void {
    const rostoCount = files?.rosto?.length ?? 0;
    const corpoCount = files?.corpo_inteiro?.length ?? 0;

    if (rostoCount < MEMBRO_FOTO_MIN_POR_TIPO || corpoCount < MEMBRO_FOTO_MIN_POR_TIPO) {
      throw new AppError(
        400,
        `Promotora requer no mínimo ${MEMBRO_FOTO_MIN_POR_TIPO} fotos de rosto e ${MEMBRO_FOTO_MIN_POR_TIPO} de corpo inteiro antes de concluir o auto-cadastro`,
      );
    }
  }

  async assertFotosPromotoraComplete(membroId: number): Promise<void> {
    const [rosto, corpo] = await Promise.all([
      membroFotoRepository.countByMembroAndTipo(membroId, MEMBRO_FOTO_TIPO.ROSTO),
      membroFotoRepository.countByMembroAndTipo(membroId, MEMBRO_FOTO_TIPO.CORPO_INTEIRO),
    ]);

    if (rosto < MEMBRO_FOTO_MIN_POR_TIPO || corpo < MEMBRO_FOTO_MIN_POR_TIPO) {
      throw new AppError(
        400,
        `Promotora requer no mínimo ${MEMBRO_FOTO_MIN_POR_TIPO} fotos de rosto e ${MEMBRO_FOTO_MIN_POR_TIPO} de corpo inteiro`,
      );
    }
  }

  async saveCadastroFotos(
    membroId: number,
    files: CadastroMembroFotoFiles,
  ): Promise<MembroFotoAttributes[]> {
    const saved: MembroFotoAttributes[] = [];
    const uploadedUrls: string[] = [];

    try {
      for (const [index, file] of (files.rosto ?? []).entries()) {
        const foto = await this.uploadAndCreate(membroId, MEMBRO_FOTO_TIPO.ROSTO, file, index + 1);
        saved.push(foto);
        uploadedUrls.push(foto.foto_url);
      }

      for (const [index, file] of (files.corpo_inteiro ?? []).entries()) {
        const foto = await this.uploadAndCreate(
          membroId,
          MEMBRO_FOTO_TIPO.CORPO_INTEIRO,
          file,
          index + 1,
        );
        saved.push(foto);
        uploadedUrls.push(foto.foto_url);
      }

      return saved;
    } catch (err) {
      await Promise.allSettled(uploadedUrls.map((url) => deleteFromS3(url)));
      throw wrapS3Error(err);
    }
  }

  async list(membroId: number, query: ListMembroFotosQuerySchema): Promise<MembroFotoAttributes[]> {
    await this.assertMembroExists(membroId);
    return membroFotoRepository.findByMembroId(membroId, { tipo: query.tipo });
  }

  async addOrReplace(
    membroId: number,
    data: CreateMembroFotoSchema,
    file?: MulterMemoryFile,
  ): Promise<MembroFotoAttributes> {
    await this.assertMembroExists(membroId);

    if (!file) {
      throw new AppError(400, 'Arquivo de foto é obrigatório');
    }

    if (data.replace_foto_id != null) {
      const existing = await membroFotoRepository.findById(data.replace_foto_id);
      if (!existing || existing.membro_id !== membroId) {
        throw new AppError(404, 'Foto não encontrada');
      }
      if (existing.tipo !== data.tipo) {
        throw new AppError(400, 'Tipo da foto substituta deve ser igual ao da foto original');
      }

      const replaced = await this.uploadAndCreate(
        membroId,
        data.tipo,
        file,
        data.ordem ?? existing.ordem,
      );
      await deleteFromS3(existing.foto_url).catch(() => undefined);
      await membroFotoRepository.delete(existing.id);
      return replaced;
    }

    return this.uploadAndCreate(membroId, data.tipo, file, data.ordem ?? null);
  }

  async remove(membroId: number, fotoId: number): Promise<void> {
    await this.assertMembroExists(membroId);

    const foto = await membroFotoRepository.findById(fotoId);
    if (!foto || foto.membro_id !== membroId) {
      throw new AppError(404, 'Foto não encontrada');
    }

    await deleteFromS3(foto.foto_url).catch(() => undefined);
    await membroFotoRepository.delete(fotoId);
  }

  private async uploadAndCreate(
    membroId: number,
    tipo: MembroFotoTipo,
    file: MulterMemoryFile,
    ordem: number | null,
  ): Promise<MembroFotoAttributes> {
    try {
      const folder = buildMembroFotoFolder(membroId, tipo);
      const upload = await uploadToS3(file, folder);
      return membroFotoRepository.create({
        membro_id: membroId,
        tipo,
        foto_url: upload.url,
        ordem,
      });
    } catch (err) {
      throw wrapS3Error(err);
    }
  }

  private async assertMembroExists(membroId: number): Promise<void> {
    const membro = await membroRepository.findById(membroId);
    if (!membro) {
      throw new AppError(404, 'Membro não encontrado');
    }
  }
}

export const membroFotoService = new MembroFotoService();
