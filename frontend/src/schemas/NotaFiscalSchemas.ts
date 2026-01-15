// src/schemas/NotaFiscalSchemas.ts
import { NotaFiscalModeloEnum } from '@/enum/NotaFiscalModeloEnum';
import { NotaFiscalStatusEnum } from '@/enum/NotaFiscalStatusEnum';
import { z } from 'zod';


const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPTED_TYPES = ['application/pdf', 'application/xml', 'text/xml', 'image/jpeg', 'image/png'];

export const notaFiscalSchema = z.object({
  modelo: z.nativeEnum(NotaFiscalModeloEnum, { message: 'Selecione um modelo válido (NFE ou NFSE).'}),
  
  status: z.nativeEnum(NotaFiscalStatusEnum, {message: 'Selecione um status válido.'}),

  // Campos Opcionais mas tipados
  numero: z.string().optional().nullable(),
  serie: z.string().optional().nullable(),
  
  valor: z.coerce
    .number({ message: "Valor deve ser um número" })
    .nonnegative("O valor não pode ser negativo")
    .optional()
    .nullable(),
    
  data_emissao: z.coerce.date().optional().nullable(), // Transforma string 'YYYY-MM-DD' em Date
  
  observacao: z.string().optional().nullable(),
  
  evento_id: z.coerce.number().int().positive().optional().nullable(),

  // Validação de Arquivo (File Object ou String URL se já existir)
  arquivo: z
    .any()
    .optional()
    .nullable()
    // Exemplo de validação customizada se for um File novo
    .refine((file) => {
      if (file instanceof File) {
        return file.size <= MAX_FILE_SIZE;
      }
      return true; // Se for null ou string (URL), passa
    }, `O tamanho máximo do arquivo é 10MB.`)
    .refine((file) => {
      if (file instanceof File) {
        return ACCEPTED_TYPES.includes(file.type);
      }
      return true;
    }, "Formato inválido. Apenas PDF, XML ou Imagens.")
});

export type NotaFiscalFormData = z.infer<typeof notaFiscalSchema>;