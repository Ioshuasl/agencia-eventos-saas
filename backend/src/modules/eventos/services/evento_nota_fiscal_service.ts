import type { PaginatedResult } from '../../../shared/utils/pagination.js';
import type { NotaFiscalAttributes } from '../../financeiro/interfaces/nota_fiscal_interface.js';
import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import type { MulterMemoryFile } from '../../../shared/integrations/storage/index.js';
import type {
  CreateEventoNotaFiscalSchema,
  ListEventoNotasFiscaisQuerySchema,
  UpdateEventoNotaFiscalSchema,
} from '../schemas/evento_nota_fiscal_schema.js';
import { eventoService } from './evento_service.js';

export class EventoNotaFiscalService {
  async list(
    eventoId: number,
    query: ListEventoNotasFiscaisQuerySchema,
  ): Promise<PaginatedResult<NotaFiscalAttributes>> {
    await eventoService.findById(eventoId);
    return financeiroPublic.listNotasFiscaisByEvento(eventoId, query);
  }

  async findById(eventoId: number, id: number): Promise<NotaFiscalAttributes> {
    await eventoService.findById(eventoId);
    return financeiroPublic.findNotaFiscalByIdForEvento(id, eventoId);
  }

  async create(
    eventoId: number,
    data: CreateEventoNotaFiscalSchema,
  ): Promise<NotaFiscalAttributes> {
    await eventoService.findById(eventoId);
    return financeiroPublic.createNotaFiscalForEvento(eventoId, data);
  }

  async update(
    eventoId: number,
    id: number,
    data: UpdateEventoNotaFiscalSchema,
  ): Promise<NotaFiscalAttributes> {
    await eventoService.findById(eventoId);
    return financeiroPublic.updateNotaFiscalForEvento(id, eventoId, data);
  }

  async delete(eventoId: number, id: number): Promise<void> {
    await eventoService.findById(eventoId);
    return financeiroPublic.deleteNotaFiscalForEvento(id, eventoId);
  }

  async uploadArquivo(
    eventoId: number,
    id: number,
    file?: MulterMemoryFile,
  ): Promise<NotaFiscalAttributes> {
    await eventoService.findById(eventoId);
    return financeiroPublic.uploadNotaFiscalArquivoForEvento(id, eventoId, file);
  }
}

export const eventoNotaFiscalService = new EventoNotaFiscalService();
