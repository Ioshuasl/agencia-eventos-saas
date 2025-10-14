import { z } from 'zod';
import { TipoRegistroEnum } from '../interfaces/TipoRegistroEnum';

export const createRegistroPontoSchema = z.object({
  body: z.object({
    promotora_id: z.number().positive({ message: 'O ID da promotora é obrigatório.' }),
    evento_id: z.number().positive({ message: 'O ID do evento é obrigatório.' }),
    hora_registro: z.coerce.date({ message: 'A hora do registro é obrigatória e deve ser uma data válida.' }),
    tipo_registro: z.nativeEnum(TipoRegistroEnum, { message: 'O tipo de registro (entrada/saida) é obrigatório.' }),
    localizacao: z.string().optional().nullable(),
  }),
});