import { MomentoEnum } from '@/enum/MomentoEnum';
import { z } from 'zod';

// (Lista de tipos mantida, está correta)
const tiposDeCampoValidos = z.enum([
  'texto',
  'numero',
  'data',
  'booleano',
  'selecao',
  'arquivo',
  'email',
]);

export const campoFormularioSchema = z.object({
  id: z.number().optional(), 
  label: z.string().min(1, { message: 'O título do campo é obrigatório.' }),
  tipo_campo: tiposDeCampoValidos,
  obrigatorio: z.boolean().default(false),
  opcoes_str: z.string().nullable().optional(), 
  
  // --- INÍCIO DA ALTERAÇÃO ---
  momento_preenchimento: z
    .array(z.nativeEnum(MomentoEnum), { message: "Momento inválido." })
    .min(1, { message: 'Pelo menos um momento deve ser selecionado.' })
    .default([MomentoEnum.ENTRADA, MomentoEnum.MEIO, MomentoEnum.SAIDA]),
  // --- FIM DA ALTERAÇÃO ---
});

/**
 * Schema principal para o formulário
 */
export const formularioSchema = z.object({
  titulo: z.string().min(1, { message: 'O título do formulário é obrigatório.' }),
  descricao: z.string().min(1, { message: 'A descrição é obrigatória.' }).nullable(),

  // --- (INÍCIO DA REFATORAÇÃO) ---
  // O campo 'evento_id' foi substituído por 'tipo_evento_id'
  // para alinhar com o FormularioModels.ts e FormularioController.ts do backend.
  tipo_evento_id: z.number({ message: 'Selecione um tipo de evento.' })
    .positive({ message: 'Selecione um tipo de evento.' }),
  // evento_id: z.number({ message: 'O ID do evento é necessário.' }), // <-- REMOVIDO
  // --- (FIM DA REFATORAÇÃO) ---

  campos: z.array(campoFormularioSchema)
    .min(1, { message: 'O formulário deve ter pelo menos um campo.' })
    .optional()
    .default([]),
});

// Tipos inferidos do Zod (sem alteração)
export type FormularioFormData = z.infer<typeof formularioSchema>;
export type CampoFormularioFormData = z.infer<typeof campoFormularioSchema>;