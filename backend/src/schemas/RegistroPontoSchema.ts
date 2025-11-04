// src/schemas/RegistroPontoSchema.ts (BACKEND)

import { z } from 'zod';
import { TipoRegistroEnum } from '../enum/TipoRegistroEnum';

// Schema para o body [REFATORADO]
const registrarPontoBodySchema = z.object({
  tipo_registro: z.nativeEnum(TipoRegistroEnum, {
    message: 'Tipo de registro inválido.'
  }),
  localizacao: z.string().min(1, { 
    message: 'Localização é obrigatória.' 
  })
});

// Schema para os params [REFATORADO]
const registrarPontoParamsSchema = z.object({
  dia_trabalho_id: z.string().transform(Number)
});

// Schema de validação para a rota de CRIAÇÃO (POST) [REFATORADO]
export const registrarPontoSchema = z.object({
  body: registrarPontoBodySchema,
  params: registrarPontoParamsSchema
});

// Schema de validação para a rota de BUSCA (GET) [MANTIDO]
export const findRegistrosSchema = z.object({
  params: z.object({
    evento_id: z.string().regex(/^\d+$/).transform(Number)
  })
});