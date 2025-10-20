import { z } from 'zod';
import { TipoRegistroEnum } from '@/enum/TipoRegistroEnum';

/**
 * Schema para validar a criação de um novo registro de ponto.
 * Espelha as regras do 'createRegistroPontoSchema' do backend.
 */
export const createRegistroPontoSchema = z.object({
  evento_id: z.number({
    message: 'O ID do evento é obrigatório.',
  }).int().positive(),

  promotora_id: z.number({
    message: 'O ID da promotora é obrigatório.',
  }).int().positive(),
  
  tipo: z.enum(TipoRegistroEnum, {
    message: 'O tipo de registro é obrigatório.',
  }),
  
  data_hora: z.coerce.date({
    message: 'A data e hora são obrigatórias.',
  }),
  
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
});

// Inferindo o tipo TypeScript a partir do schema para uso no formulário
export type CreateRegistroPontoFormData = z.infer<typeof createRegistroPontoSchema>;
