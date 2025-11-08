// Arquivo: src/schemas/RegistroPontoSchema.ts (BACKEND - CORRIGIDO)

import { z } from 'zod';
// Importamos o Enum atualizado que tem todos os 4 tipos
import { TipoRegistroEnum } from '../enum/TipoRegistroEnum'; 

// Schema para o body da requisição de REGISTRO
const registrarPontoBodySchema = z.object({
  evento_id: z.number().positive({
    message: "O ID do evento é obrigatório."
  }),
  
  // --- CORREÇÃO AQUI ---
  // Trocamos a mensagem de erro para uma mais genérica
  // O z.nativeEnum(TipoRegistroEnum) já vai validar 
  // automaticamente contra 'Entrada', 'Saida', 'InicioIntervalo', e 'FimIntervalo'.
  tipo_registro: z.nativeEnum(TipoRegistroEnum, {
    message: "O tipo de registro fornecido é inválido."
  }),
  // ---------------------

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