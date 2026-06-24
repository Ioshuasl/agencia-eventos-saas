import { z } from 'zod';
import { DIARIA_TIPO_PAGAMENTO_VALUES } from '../enum/diaria_tipo_pagamento_enum.js';

const horaSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Horário inválido — use HH:mm');

const dateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida — use YYYY-MM-DD');

const moneySchema = z
  .number({ message: 'valor inválido' })
  .nonnegative('valor deve ser zero ou positivo');

const intervaloSchema = horaSchema.nullable().optional();

const diariaFieldsSchema = z.object({
  evento_membro_id: z.coerce.number().int().positive(),
  data: dateSchema,
  hora_inicio: horaSchema,
  hora_fim: horaSchema,
  hora_intervalo_inicio: intervaloSchema,
  hora_intervalo_fim: intervaloSchema,
  valor: moneySchema,
  tipo_pagamento: z.enum(DIARIA_TIPO_PAGAMENTO_VALUES),
});

function addHorarioIssues(
  ctx: z.RefinementCtx,
  data: {
    hora_inicio: string;
    hora_fim: string;
    hora_intervalo_inicio?: string | null;
    hora_intervalo_fim?: string | null;
  },
): void {
  if (data.hora_fim <= data.hora_inicio) {
    ctx.addIssue({
      code: 'custom',
      message: 'hora_fim deve ser posterior a hora_inicio',
      path: ['hora_fim'],
    });
  }

  const hasInicio = data.hora_intervalo_inicio != null && data.hora_intervalo_inicio !== '';
  const hasFim = data.hora_intervalo_fim != null && data.hora_intervalo_fim !== '';

  if (hasInicio !== hasFim) {
    ctx.addIssue({
      code: 'custom',
      message: 'Informe hora_intervalo_inicio e hora_intervalo_fim juntos',
      path: ['hora_intervalo_inicio'],
    });
    return;
  }

  if (!hasInicio || !hasFim) {
    return;
  }

  if (data.hora_intervalo_fim! <= data.hora_intervalo_inicio!) {
    ctx.addIssue({
      code: 'custom',
      message: 'hora_intervalo_fim deve ser posterior a hora_intervalo_inicio',
      path: ['hora_intervalo_fim'],
    });
  }

  if (
    data.hora_intervalo_inicio! < data.hora_inicio ||
    data.hora_intervalo_fim! > data.hora_fim
  ) {
    ctx.addIssue({
      code: 'custom',
      message: 'Intervalo deve estar dentro do horário da diária',
      path: ['hora_intervalo_inicio'],
    });
  }
}

export const createDiariaSchema = diariaFieldsSchema.superRefine((data, ctx) => {
  addHorarioIssues(ctx, data);
});

export const updateDiariaSchema = diariaFieldsSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  })
  .superRefine((data, ctx) => {
    if (
      data.hora_inicio !== undefined ||
      data.hora_fim !== undefined ||
      data.hora_intervalo_inicio !== undefined ||
      data.hora_intervalo_fim !== undefined
    ) {
      if (data.hora_inicio === undefined || data.hora_fim === undefined) {
        ctx.addIssue({
          code: 'custom',
          message: 'Informe hora_inicio e hora_fim juntos ao alterar horários',
          path: ['hora_inicio'],
        });
        return;
      }

      addHorarioIssues(ctx, {
        hora_inicio: data.hora_inicio,
        hora_fim: data.hora_fim,
        hora_intervalo_inicio: data.hora_intervalo_inicio,
        hora_intervalo_fim: data.hora_intervalo_fim,
      });
    }
  });

export const listDiariasQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  evento_membro_id: z.coerce.number().int().positive().optional(),
  membro_id: z.coerce.number().int().positive().optional(),
  data: dateSchema.optional(),
});

export const diariaIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const agendaMembroQuerySchema = z
  .object({
    data_inicio: dateSchema.optional(),
    data_fim: dateSchema.optional(),
  })
  .refine(
    (data) => {
      if (data.data_inicio && data.data_fim) {
        return data.data_fim >= data.data_inicio;
      }
      return true;
    },
    { message: 'data_fim deve ser igual ou posterior a data_inicio', path: ['data_fim'] },
  );

export type CreateDiariaSchema = z.infer<typeof createDiariaSchema>;
export type UpdateDiariaSchema = z.infer<typeof updateDiariaSchema>;
export type ListDiariasQuerySchema = z.infer<typeof listDiariasQuerySchema>;
export type AgendaMembroQuerySchema = z.infer<typeof agendaMembroQuerySchema>;
