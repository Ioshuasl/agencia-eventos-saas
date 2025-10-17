import { z } from 'zod';

export const enderecoSchema = z.object({
  logradouro: z.string().min(1, { message: 'O logradouro é obrigatório.' }),
  numero: z.string().min(1, { message: 'O número é obrigatório.' }),
  complemento: z.string().nullable().optional(), // Opcional e pode ser nulo
  bairro: z.string().min(1, { message: 'O bairro é obrigatório.' }),
  cidade: z.string().min(1, { message: 'A cidade é obrigatória.' }),
  estado: z.string().length(2, { message: 'O estado deve ter 2 caracteres (UF).' }),
  cep: z.string().min(8, { message: 'O CEP deve ter no mínimo 8 dígitos.' }),
});
