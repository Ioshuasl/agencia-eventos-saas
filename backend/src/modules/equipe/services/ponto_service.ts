import { StorageFolders, uploadToS3, type MulterMemoryFile } from '../../../shared/integrations/storage/index.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { formulariosPublic } from '../../formularios/formularios_public.js';
import { PONTO_STATUS_VALIDACAO } from '../enum/ponto_status_validacao_enum.js';
import { PONTO_TIPO, type PontoTipo } from '../enum/ponto_tipo_enum.js';
import type { PontoAttributes } from '../interfaces/ponto_interface.js';
import { pontoRepository } from '../repositories/ponto_repository.js';
import type { ListPontosQuerySchema, RegistrarPontoSchema } from '../schemas/registrar_ponto_schema.js';
import { diariaService } from './diaria_service.js';

const TIPOS_COM_FOTO_OBRIGATORIA: PontoTipo[] = [PONTO_TIPO.ENTRADA, PONTO_TIPO.SAIDA];

export class PontoService {
  async registrar(
    data: RegistrarPontoSchema,
    file?: MulterMemoryFile,
  ): Promise<PontoAttributes> {
    await diariaService.findById(data.diaria_id);

    if (data.form_version_id !== undefined) {
      await formulariosPublic.findVersionByIdOnly(data.form_version_id);
    }

    if (TIPOS_COM_FOTO_OBRIGATORIA.includes(data.tipo) && !file) {
      throw new AppError(400, 'Foto obrigatória para entrada e saída — use campo multipart "foto"');
    }

    const existing = await pontoRepository.findByDiariaId(data.diaria_id);
    this.validateSequence(data.tipo, existing);

    let fotoUrl: string | null = null;
    if (file) {
      const upload = await uploadToS3(file, StorageFolders.pontos);
      fotoUrl = upload.url;
    }

    return pontoRepository.create({
      diaria_id: data.diaria_id,
      tipo: data.tipo,
      data_hora: data.data_hora ?? new Date(),
      foto_url: fotoUrl,
      status_validacao: PONTO_STATUS_VALIDACAO.PENDENTE,
      form_version_id: data.form_version_id ?? null,
    });
  }

  async list(query: ListPontosQuerySchema): Promise<PaginatedResult<PontoAttributes>> {
    const pagination = parsePagination(query);
    const { rows, count } = await pontoRepository.findAndCountAll(
      { diaria_id: query.diaria_id },
      pagination.offset,
      pagination.limit,
    );
    return buildPaginatedResult(rows, count, pagination);
  }

  async listByDiariaId(diariaId: number): Promise<PontoAttributes[]> {
    await diariaService.findById(diariaId);
    return pontoRepository.findByDiariaId(diariaId);
  }

  async findById(id: number): Promise<PontoAttributes> {
    const ponto = await pontoRepository.findById(id);
    if (!ponto) {
      throw new AppError(404, 'Ponto não encontrado');
    }
    return ponto;
  }

  private validateSequence(tipo: PontoTipo, existing: PontoAttributes[]): void {
    const tipos = existing.map((ponto) => ponto.tipo);
    const has = (value: PontoTipo) => tipos.includes(value);

    if (has(tipo)) {
      throw new AppError(409, `Ponto de ${tipo} já registrado para esta diária`);
    }

    switch (tipo) {
      case PONTO_TIPO.ENTRADA:
        if (tipos.length > 0) {
          throw new AppError(409, 'Entrada deve ser o primeiro ponto da diária');
        }
        break;
      case PONTO_TIPO.INTERVALO_INICIO:
        if (!has(PONTO_TIPO.ENTRADA)) {
          throw new AppError(409, 'Registre a entrada antes do início do intervalo');
        }
        if (has(PONTO_TIPO.SAIDA)) {
          throw new AppError(409, 'Não é possível registrar intervalo após a saída');
        }
        break;
      case PONTO_TIPO.INTERVALO_FIM:
        if (!has(PONTO_TIPO.INTERVALO_INICIO)) {
          throw new AppError(409, 'Registre o início do intervalo antes do fim');
        }
        if (has(PONTO_TIPO.SAIDA)) {
          throw new AppError(409, 'Não é possível registrar intervalo após a saída');
        }
        break;
      case PONTO_TIPO.SAIDA:
        if (!has(PONTO_TIPO.ENTRADA)) {
          throw new AppError(409, 'Registre a entrada antes da saída');
        }
        if (has(PONTO_TIPO.INTERVALO_INICIO) && !has(PONTO_TIPO.INTERVALO_FIM)) {
          throw new AppError(409, 'Registre o fim do intervalo antes da saída');
        }
        break;
      default:
        break;
    }
  }
}

export const pontoService = new PontoService();
