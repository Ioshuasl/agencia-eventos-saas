import { z } from 'zod';

/**
 * Schema Zod para o formulário de CRIAÇÃO e ATUALIZAÇÃO de Tipo de Evento.
 * * Ele espelha as regras do `TipoEventoSchema.ts` do backend:
 * - nome: min(3), max(150)
 * - ativo: boolean, default(true)
 */
export const tipoEventoFormSchema = z.object({
  /**
   * O ID é opcional. Ele não existirá na criação,
   * mas será necessário para popular o formulário na edição.
   */
  id: z.number().optional(),

  /**
   * O nome do tipo de evento.
   * As regras de min/max vêm do backend.
   */
  nome: z.string()
    .min(3, { message: 'O nome deve ter pelo menos 3 caracteres.' })
    .max(150, { message: 'O nome não pode exceder 150 caracteres.' }),
  
  /**
   * O status. Por padrão, um novo item é 'ativo'.
   */
  ativo: z.boolean().optional().default(true),
});

/**
 * Tipo inferido do Zod para ser usado no seu formulário React Hook Form.
 */
export type TipoEventoFormData = z.infer<typeof tipoEventoFormSchema>;