// schemas/FormularioSchema.ts

import { z } from 'zod';
import { TipoCampoEnum } from '../enum/TipoCampoEnum';
import { MomentoEnum } from '../enum/MomentoEnum';

/**
 * Schema para um campo individual (baseado no FormularioController.ts)
 * Agora inclui 'id' opcional para suportar a sincronização no update.
 */
/**
 * Schema para um campo individual (baseado no FormularioController.ts)
 */
const campoFormularioSchema = z.object({
  id: z.number().optional(),
  tipo_campo: z.nativeEnum(TipoCampoEnum, { message: 'Tipo de campo inválido.' }),
  label: z.string().min(1, { message: 'O label do campo é obrigatório.' }),
  obrigatorio: z.boolean().optional().default(false),
  
  // --- INÍCIO DA ALTERAÇÃO ---
  momento_preenchimento: z
    .array(z.nativeEnum(MomentoEnum, { message: "Valor inválido para momento de preenchimento." }))
    .min(1, { message: "Pelo menos um momento de preenchimento deve ser selecionado." }) // Garante que o array não seja vazio
    .optional()
    .default([MomentoEnum.ENTRADA, MomentoEnum.MEIO, MomentoEnum.SAIDA]), // Valor padrão
  // --- FIM DA ALTERAÇÃO ---
});

/**
 * Schema para o CORPO (body) da criação de um Formulário
 */
const createFormularioBodySchema = z.object({
  // --- CAMPO ATUALIZADO ---
  tipo_evento_id: z.number().positive({ message: 'O ID do tipo de evento é obrigatório.' }), // (lógica adaptada)
  // -------------------------

  titulo: z.string().min(1, { message: 'O título é obrigatório.' }), //
  descricao: z.string().optional().nullable(), //
  
  // Atualizado para usar o schema de campo mais completo e min(1)
  campos: z.array(campoFormularioSchema)
    .min(1, { message: 'O formulário deve ter pelo menos um campo.' })
    .optional(),
});

/**
 * Schema para a rota de CRIAÇÃO (POST /formularios)
 */
export const createFormularioSchema = z.object({
  body: createFormularioBodySchema, //
});

/**
 * Schema para os parâmetros de rota (ex: /formularios/1)
 */
const paramsSchema = z.object({
  id: z.string()
    .regex(/^\d+$/, { message: "O ID do formulário deve ser um número." })
    .transform(Number), //
});

/**
 * Schema para a rota de ATUALIZAÇÃO (PUT /formularios/:id)
 *
 * Refatorado para:
 * 1. Omitir 'tipo_evento_id' (não se deve mudar o pai de um formulário).
 * 2. Tornar todos os outros campos (incluindo 'campos') opcionais.
 */
export const updateFormularioSchema = z.object({
  params: paramsSchema,
  body: createFormularioBodySchema
    .omit({ tipo_evento_id: true }) // Não permite alterar o tipo de evento
    .partial(), // Torna 'titulo', 'descricao' e 'campos' opcionais
});

/**
 * Schema para rotas que usam apenas ID (GET por ID, DELETE)
 */
export const idParamSchema = z.object({
  params: paramsSchema,
});