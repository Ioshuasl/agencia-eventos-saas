import { z } from 'zod';
import { FORMULARIO_PADRAO_TIPOS } from '../catalog/formulario_padrao_catalog.js';

export const formularioPadraoTipoParamSchema = z.object({
  tipo: z.enum(FORMULARIO_PADRAO_TIPOS),
});

export const personalizarFormularioPadraoSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(1, 'Nome é obrigatório')
    .max(255, 'Nome deve ter no máximo 255 caracteres')
    .optional(),
});

export type FormularioPadraoTipoParamSchema = z.infer<typeof formularioPadraoTipoParamSchema>;
export type PersonalizarFormularioPadraoSchema = z.infer<typeof personalizarFormularioPadraoSchema>;
