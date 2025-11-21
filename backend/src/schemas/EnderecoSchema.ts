import { z } from 'zod';

export const enderecoSchema = z.object({

  logradouro: z.string().optional().nullable(),
  numero: z.string().optional().nullable(),    
  complemento: z.string().optional().nullable(),
  bairro: z.string().optional().nullable(),    
  cep: z.string().optional().nullable(),       
  cidade: z.string().min(1, { message: 'A cidade é obrigatória.' }),
  estado: z.string().length(2, { message: 'O estado deve ter 2 caracteres.' }),
});