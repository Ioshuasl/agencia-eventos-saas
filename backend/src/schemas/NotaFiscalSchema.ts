import { z } from 'zod';
import { NotaFiscalModeloEnum } from '../enum/NotaFiscalModeloEnum';
import { NotaFiscalStatusEnum } from '../enum/NotaFiscalStatusEnum';

export const createNotaFiscalSchema = z.object({
  body: z.object({
    modelo: z.nativeEnum(NotaFiscalModeloEnum, {
      message: 'Modelo inválido (NFE ou NFSE).',
    }),
    status: z.nativeEnum(NotaFiscalStatusEnum, {
      message: 'Status inválido.',
    }),
    
    // Campos Opcionais
    numero: z.string().optional().nullable(),
    serie: z.string().optional().nullable(),
    valor: z.coerce.number().positive().optional().nullable(),
    data_emissao: z.coerce.date().optional().nullable(),
    url_arquivo: z.string().url('URL inválida').optional().nullable(),
    observacao: z.string().optional().nullable(),
    evento_id: z.number().int().positive().optional().nullable(),
  })
});

export const updateNotaFiscalSchema = z.object({
  body: createNotaFiscalSchema.shape.body.partial()
});