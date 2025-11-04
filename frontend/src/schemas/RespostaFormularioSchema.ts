// src/schemas/RespostaFormularioSchema.ts

import { z } from 'zod';

/**
 * Schema para validar UMA resposta individual.
 * O frontend usará isso para validar cada campo dinamicamente.
 * Baseado no 'respostaSchema' do backend.
 */
export const respostaIndividualSchema = z.object({
  campo_id: z.number().positive(),
  resposta: z.string(), // Permite string vazia para campos não obrigatórios
});

/**
 * Schema para validar o PAYLOAD COMPLETO que será enviado para a API.
 * O frontend deve montar um objeto que siga este formato.
 * Baseado no 'createBulkRespostasBodySchema' do backend.
 */
export const createBulkRespostasSchema = z.object({
  /**
   * O ID da diária de trabalho que está sendo respondida.
   *
   */
  dia_trabalho_id: z.number().positive({ 
    message: 'O ID da diária de trabalho é obrigatório.' 
  }),
  
  /**
   * O array de respostas.
   *
   */
  respostas: z.array(respostaIndividualSchema).min(1, { 
    message: 'É necessário enviar pelo menos uma resposta.' 
  })
});

/**
 * Inferindo os tipos TypeScript para o frontend.
 */
export type RespostaIndividualFormData = z.infer<typeof respostaIndividualSchema>;
export type BulkRespostasFormData = z.infer<typeof createBulkRespostasSchema>;