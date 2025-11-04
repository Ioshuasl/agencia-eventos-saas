// src/schemas/AjusteDiariaSchema.ts

import { z } from 'zod';
import { AjusteDiariaTipoEnum } from '../enum/AjusteDiariaTipoEnum';

/**
 * Schema Zod para o formulário de criação de um novo ajuste (Gasto ou Desconto).
 * Baseado no 'createAjusteBodySchema' do backend.
 */
export const ajusteDiariaSchema = z.object({
  /**
   * O tipo de ajuste.
   *
   */
  tipo: z.nativeEnum(AjusteDiariaTipoEnum, {
    message: "O tipo deve ser 'gasto_extra' ou 'desconto'."
  }),
  
  /**
   * A descrição do ajuste (ex: "Almoço", "Uber").
   *
   */
  descricao: z.string().min(1, { 
    message: 'A descrição é obrigatória.' 
  }).max(255, { message: 'Descrição muito longa (máx. 255 caracteres).' }),
  
  /**
   * O valor do ajuste.
   * Usamos z.coerce.number() para converter o input do formulário (que pode ser string)
   * para um número, antes de validar se é positivo.
   *
   */
  valor: z.coerce.number({
    message: 'O valor deve ser um número.'
  }).positive({ 
    message: 'O valor deve ser maior que zero.' 
  })
});

/**
 * Inferindo o tipo TypeScript a partir do schema para uso no formulário.
 */
export type AjusteDiariaFormData = z.infer<typeof ajusteDiariaSchema>;