import { z } from 'zod';
import { TipoCampoEnum } from '../enum/TipoCampoEnum';
import { MomentoEnum } from '../enum/MomentoEnum';

const campoFormularioBodySchema = z.object({
  tipo_campo: z.enum(TipoCampoEnum),
  label: z.string().min(1, { message: 'O label do campo é obrigatório.' }),
  obrigatorio: z.boolean().optional(),
  momento_preenchimento: z.enum(MomentoEnum),
});

export const createCampoFormularioSchema = z.object({
  params: z.object({
    formularioId: z.string().regex(/^\d+$/).transform(Number),
  }),
  body: campoFormularioBodySchema,
});

export const updateCampoFormularioSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/).transform(Number),
  }),
  body: campoFormularioBodySchema.partial(),
});