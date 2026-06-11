import { z } from 'zod';

const orcamentoItemInputSchema = z.object({
  descricao: z.string().trim().min(1, 'Descrição do item é obrigatória'),
  quantidade: z.coerce.number().int().positive('Quantidade deve ser positiva'),
  valor_unitario: z.coerce.number().nonnegative('Valor unitário não pode ser negativo'),
});

export const createOrcamentoSchema = z.object({
  cliente_id: z.coerce.number().int().positive(),
  nome_evento: z.string().trim().min(1, 'Nome do evento é obrigatório'),
  descricao: z.string().trim().nullable().optional(),
  itens: z.array(orcamentoItemInputSchema).optional(),
});

export type CreateOrcamentoSchema = z.infer<typeof createOrcamentoSchema>;
