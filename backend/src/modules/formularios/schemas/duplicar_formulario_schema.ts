import { z } from 'zod';

const nomeOpcionalSchema = z
  .string()
  .trim()
  .min(1, 'Nome é obrigatório')
  .max(255, 'Nome deve ter no máximo 255 caracteres')
  .optional();

export const duplicarFormularioSchema = z.object({
  nome: nomeOpcionalSchema,
});

export const instanciarFormularioSchema = z.object({
  nome: nomeOpcionalSchema,
});

export type DuplicarFormularioSchema = z.infer<typeof duplicarFormularioSchema>;
export type InstanciarFormularioSchema = z.infer<typeof instanciarFormularioSchema>;
