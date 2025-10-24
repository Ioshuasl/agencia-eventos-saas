// Arquivo: src/schemas/RegistroPontoSchema.ts

import { z } from 'zod';
import { TipoRegistroEnum } from '../interfaces/TipoRegistroEnum';

// Schema para o body da requisição de REGISTRO (Entrada/Saída)
const registrarPontoBodySchema = z.object({
  evento_id: z.number().positive({
    message: "O ID do evento é obrigatório."
  }),
  tipo_registro: z.nativeEnum(TipoRegistroEnum, {
    message: "O tipo de registro deve ser 'Entrada' ou 'Saida'."
  }),
  localizacao: z.string().min(1, { 
    message: 'A localização (GPS) é obrigatória.' 
  })
});

// Schema para o parâmetro :evento_id (para buscar histórico)
const eventoParamsSchema = z.object({
  evento_id: z.string().regex(/^\d+$/, { 
    message: "O ID do evento deve ser um número." 
  }).transform(Number)
});

// Schema de validação para a rota de REGISTRO (POST)
export const registrarPontoSchema = z.object({
  body: registrarPontoBodySchema
});

// Schema de validação para a rota de LISTAGEM (GET)
export const findRegistrosSchema = z.object({
  params: eventoParamsSchema
});