import { z } from 'zod';
import { LancamentoTipoEnum } from '../interfaces/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../interfaces/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../interfaces/LancamentoStatusEnum';

const createLancamentoBodySchema = z.object({
  codigo_evento: z.string().optional().nullable(),
  tipo: z.nativeEnum(LancamentoTipoEnum),
  categoria_entidade: z.nativeEnum(CategoriaEntidadeEnum),
  entidade_id: z.number().positive().optional().nullable(),
  descricao: z.string().min(1, { message: 'A descrição é obrigatória.' }),
  valor: z.number().positive({ message: 'O valor deve ser positivo.' }),
  data_vencimento: z.coerce.date().optional().nullable(),
  data_liquidacao: z.coerce.date().optional().nullable(),
  status: z.nativeEnum(LancamentoStatusEnum).optional(),
  forma_pagamento: z.string().optional().nullable(),
  usuario_lancamento: z.number().positive().optional().nullable(),
  evento_id: z.number().positive().optional().nullable(),
  evento_promotora_id: z.number().positive().optional().nullable(),
  evento_fornecedor_id: z.number().positive().optional().nullable(),
});

export const createLancamentoSchema = z.object({
  body: createLancamentoBodySchema,
});

export const updateLancamentoSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, "O ID deve ser um número.").transform(Number),
  }),
  body: createLancamentoBodySchema.partial(),
});