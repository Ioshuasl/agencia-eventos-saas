// Arquivo: src/schemas/AjusteDiariaSchema.ts

import { z } from 'zod';
import { AjusteDiariaTipoEnum } from '../interfaces/AjusteDiariaTipoEnum';

// Schema para o body da requisição de CRIAÇÃO
const createAjusteBodySchema = z.object({
  tipo: z.nativeEnum(AjusteDiariaTipoEnum, {
    message: "O tipo deve ser 'gasto_extra' ou 'desconto'."
  }),
  descricao: z.string().min(1, { 
    message: 'A descrição é obrigatória.' 
  }).max(255, { message: 'Descrição muito longa.' }),
  valor: z.number().positive({ 
    message: 'O valor deve ser positivo.' 
  })
});

// Schema para o parâmetro :dia_trabalho_id
const diaTrabalhoParamsSchema = z.object({
  dia_trabalho_id: z.string().regex(/^\d+$/, { 
    message: "O ID da diária de trabalho deve ser um número." 
  }).transform(Number)
});

// Schema para o parâmetro :ajuste_id
const ajusteParamsSchema = z.object({
  ajuste_id: z.string().regex(/^\d+$/, { 
    message: "O ID do ajuste deve ser um número." 
  }).transform(Number)
});

// Schema de validação para a rota de CRIAÇÃO (POST)
export const createAjusteSchema = z.object({
  body: createAjusteBodySchema,
  params: diaTrabalhoParamsSchema
});

// Schema de validação para a rota de LISTAGEM (GET)
export const findAjustesSchema = z.object({
  params: diaTrabalhoParamsSchema
});

// Schema de validação para a rota de DELEÇÃO (DELETE)
export const deleteAjusteSchema = z.object({
  params: ajusteParamsSchema
});