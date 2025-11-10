// Arquivo: src/schemas/RespostaFormularioSchema.ts (CORRIGIDO)

import { z } from 'zod';

// Schema para uma resposta individual (para o array)
const respostaSchema = z.object({
  campo_id: z.number().positive({ message: 'O ID do campo é obrigatório.' }),
  
  // --- INÍCIO DA CORREÇÃO ---
  // A 'resposta' pode vir do frontend como string, número, booleano ou nulo.
  resposta: z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null()
  ])
  // Transformamos todos os valores em string para salvar no banco (que é TEXT)
  .transform(val => (val === null ? "" : String(val))),
  // --- FIM DA CORREÇÃO ---
});

// Schema para o body da requisição de criação em massa
const createBulkRespostasBodySchema = z.object({
  dia_trabalho_id: z.number().positive({ 
    message: 'O ID da diária de trabalho é obrigatório.' 
  }),
  respostas: z.array(respostaSchema).min(1, { 
    message: 'É necessário enviar pelo menos uma resposta.' 
  })
});

// Schema de validação para a rota de CRIAÇÃO (POST)
export const createBulkRespostasSchema = z.object({
  body: createBulkRespostasBodySchema
});

// Schema de validação para a rota de BUSCA (GET)
export const findRespostasSchema = z.object({
  params: z.object({
    dia_trabalho_id: z.string().regex(/^\d+$/, { 
      message: "O ID da diária de trabalho deve ser um número." 
    }).transform(Number)
  })
});