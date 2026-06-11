import { z } from 'zod';
import { DESPESA_STATUS_VALUES, DESPESA_TIPO, DESPESA_TIPO_VALUES } from '../enum/index.js';

const moneySchema = z.coerce
  .number()
  .positive('Valor deve ser maior que zero')
  .refine((value) => Number.isFinite(value), { message: 'Valor inválido' });

const descricaoSchema = z.string().trim().min(1, 'Descrição é obrigatória').max(500);

function validateBeneficiarioVinculos(
  data: {
    tipo: (typeof DESPESA_TIPO_VALUES)[number];
    evento_id?: number | null;
    membro_id?: number | null;
    fornecedor_id?: number | null;
  },
  ctx: z.RefinementCtx,
): void {
  if (data.membro_id != null && data.fornecedor_id != null) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Informe membro_id ou fornecedor_id, não ambos',
      path: ['fornecedor_id'],
    });
  }

  if (data.tipo === DESPESA_TIPO.EQUIPE) {
    if (data.evento_id == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'evento_id é obrigatório para despesas de equipe',
        path: ['evento_id'],
      });
    }
    if (data.membro_id == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'membro_id é obrigatório para despesas de equipe',
        path: ['membro_id'],
      });
    }
    if (data.fornecedor_id != null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'fornecedor_id deve ser nulo para despesas de equipe',
        path: ['fornecedor_id'],
      });
    }
  }

  if (data.tipo === DESPESA_TIPO.FORNECEDOR) {
    if (data.evento_id == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'evento_id é obrigatório para despesas de fornecedor',
        path: ['evento_id'],
      });
    }
    if (data.fornecedor_id == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'fornecedor_id é obrigatório para despesas de fornecedor',
        path: ['fornecedor_id'],
      });
    }
    if (data.membro_id != null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'membro_id deve ser nulo para despesas de fornecedor',
        path: ['membro_id'],
      });
    }
  }

  if (data.tipo === DESPESA_TIPO.RECORRENTE) {
    if (data.membro_id != null || data.fornecedor_id != null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Despesas recorrentes não possuem beneficiário vinculado',
        path: ['tipo'],
      });
    }
  }
}

export const createDespesaSchema = z
  .object({
    evento_id: z.coerce.number().int().positive().nullable().optional(),
    tipo: z.enum(DESPESA_TIPO_VALUES),
    descricao: descricaoSchema,
    valor: moneySchema,
    categoria_id: z.coerce.number().int().positive().nullable().optional(),
    comprovante_url: z.string().trim().url('URL inválida').max(2048).nullable().optional(),
    membro_id: z.coerce.number().int().positive().nullable().optional(),
    fornecedor_id: z.coerce.number().int().positive().nullable().optional(),
  })
  .superRefine(validateBeneficiarioVinculos);

export const updateDespesaSchema = z
  .object({
    descricao: descricaoSchema.optional(),
    valor: moneySchema.optional(),
    status: z.enum(DESPESA_STATUS_VALUES).optional(),
    categoria_id: z.coerce.number().int().positive().nullable().optional(),
    comprovante_url: z.string().trim().url('URL inválida').max(2048).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listDespesasQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  evento_id: z.coerce.number().int().positive().optional(),
  tipo: z.enum(DESPESA_TIPO_VALUES).optional(),
  status: z.enum(DESPESA_STATUS_VALUES).optional(),
  membro_id: z.coerce.number().int().positive().optional(),
  fornecedor_id: z.coerce.number().int().positive().optional(),
});

export const despesaIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateDespesaSchema = z.infer<typeof createDespesaSchema>;
export type UpdateDespesaSchema = z.infer<typeof updateDespesaSchema>;
export type ListDespesasQuerySchema = z.infer<typeof listDespesasQuerySchema>;
