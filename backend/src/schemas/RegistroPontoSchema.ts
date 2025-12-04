import { z } from 'zod';
import { TipoRegistroEnum } from '../enum/TipoRegistroEnum'; 

const registrarPontoBodySchema = z.object({
  // coerce é necessário porque multipart/form-data envia números como string
  evento_id: z.coerce.number().positive({
    message: "O ID do evento é obrigatório."
  }),
  
  tipo_registro: z.nativeEnum(TipoRegistroEnum, {
    message: "O tipo de registro fornecido é inválido."
  }),

  localizacao: z.string().min(1, { 
    message: 'A localização (GPS) é obrigatória.' 
  })
});

const eventoParamsSchema = z.object({
  evento_id: z.string().regex(/^\d+$/, { 
    message: "O ID do evento deve ser um número." 
  }).transform(Number)
});

export const registrarPontoSchema = z.object({
  body: registrarPontoBodySchema
});

export const findRegistrosSchema = z.object({
  params: eventoParamsSchema
});