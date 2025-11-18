import { z } from 'zod';

/**
 * Helper de pré-processamento para converter inputs vazios ou NaN
 * em um número válido para validação.
 */
const numberToPositiveInt = z.preprocess(
  (val) => (val === "" || val === null || (typeof val === 'number' && isNaN(val)) ? null : Number(val)),
  z.number({ 
      message: "O próximo valor é obrigatório.", 
    })
    .int({ message: "O valor deve ser um número inteiro." })
    .positive({ message: 'O valor deve ser maior que zero.' })
);

/**
 * Schema Zod para o formulário de Sequência.
 */
export const sequenciaSchema = z.object({
  nome: z.string()
    .min(1, { message: 'O nome da sequência é obrigatório.' })
    .regex(/^[a-z_]+$/, { message: 'O nome deve conter apenas letras minúsculas e underscore (_).' }),
    
  proximo_valor: numberToPositiveInt,
});

/**
 * Tipo TypeScript inferido do schema para usar no formulário (React Hook Form).
 */
export type SequenciaFormData = z.infer<typeof sequenciaSchema>;