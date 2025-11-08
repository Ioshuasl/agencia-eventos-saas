import { z } from 'zod';
import { TipoCampoEnum } from '@/enum/TipoCampoEnum';
import { MomentoPreenchimentoEnum } from '@/enum/MomentoPreenchimentoEnum';

/**
 * Schema base com as regras comuns para criação e atualização de um campo de formulário.
 */

const momentosValidos = z.enum([
  'entrada',
  'saida',
  'ambos',
]);

const campoFormularioBaseSchema = z.object({
  label: z.string({
    message: 'O rótulo (label) do campo é obrigatório.',
  }).min(3, 'O rótulo deve ter no mínimo 3 caracteres.'),
  
  tipo: z.enum(TipoCampoEnum),
  
  placeholder: z.string()
    .max(100, 'O placeholder deve ter no máximo 100 caracteres.')
    .optional()
    .nullable(),
  
  opcoes: z.array(z.string())
    .optional()
    .nullable(),
  
  obrigatorio: z.boolean().default(false),
  momento_preenchimento: momentosValidos.default('ambos'),
});

/**
 * Adiciona uma validação condicional: se o tipo do campo for 'select', 'radio' ou 'checkbox',
 * o campo 'opcoes' se torna obrigatório e não pode ser vazio.
 */
export const createCampoFormularioSchema = campoFormularioBaseSchema.superRefine((data, ctx) => {
  const tiposComOpcoes = ['select', 'radio', 'checkbox'];
  
  if (tiposComOpcoes.includes(data.tipo) && (!data.opcoes || data.opcoes.length === 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Para este tipo de campo, é necessário fornecer ao menos uma opção.',
      path: ['opcoes'], // Indica qual campo do formulário está com o erro
    });
  }
});

/**
 * Schema para a atualização de um campo.
 * Todos os campos se tornam opcionais.
 */
export const updateCampoFormularioSchema = createCampoFormularioSchema.partial();


// Inferindo os tipos TypeScript a partir dos schemas
export type CreateCampoFormularioFormData = z.infer<typeof createCampoFormularioSchema>;
export type UpdateCampoFormularioFormData = z.infer<typeof updateCampoFormularioSchema>;
