import { z } from 'zod';

// Lista de tipos de campo permitidos, baseada no TipoCampoEnum.ts do backend
const tiposDeCampoValidos = z.enum([
  'texto',
  'numero',
  'data',
  'booleano',
  'selecao', // <-- 'selecao_unica' e 'selecao_multipla' foram unificadas para 'selecao'
  'arquivo',
  'email',
]);

/**
 * Schema para um único campo (refatorado)
 */
export const campoFormularioSchema = z.object({
  id: z.number().optional(), 
  label: z.string().min(1, { message: 'O título do campo é obrigatório.' }),
  tipo_campo: tiposDeCampoValidos, // <-- Refatorado para usar o enum do backend
  obrigatorio: z.boolean().default(false),
  
  // Campo auxiliar para o formulário (será convertido para string[] | null)
  opcoes_str: z.string().nullable().optional(), 
});

/**
 * Schema principal para o formulário
 */
export const formularioSchema = z.object({
  titulo: z.string().min(1, { message: 'O título do formulário é obrigatório.' }),
  descricao: z.string().min(1, { message: 'A descrição é obrigatória.' }).nullable(),
  // Mensagem alterada para consistência com o schema Zod do backend
  evento_id: z.number({ message: 'O ID do evento é necessário.' }), 
  
  campos: z.array(campoFormularioSchema)
    .min(1, { message: 'O formulário deve ter pelo menos um campo.' })
    .optional()
    .default([]),
});

// Tipos inferidos do Zod
export type FormularioFormData = z.infer<typeof formularioSchema>;
export type CampoFormularioFormData = z.infer<typeof campoFormularioSchema>;