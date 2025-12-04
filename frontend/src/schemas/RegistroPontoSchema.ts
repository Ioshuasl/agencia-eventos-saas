import { z } from 'zod';
import { TipoRegistroEnum } from '@/enum/TipoRegistroEnum';

/**
 * Schema para validar a criação de um novo registro de ponto.
 */
export const createRegistroPontoSchema = z.object({
  evento_id: z.number({
    message: 'O ID do evento é obrigatório.',
  }).int().positive(),

  // O ID da promotora geralmente vem do Token no backend, 
  // mas se seu form precisa, mantemos aqui.
  promotora_id: z.number().optional(), 
  
  tipo: z.nativeEnum(TipoRegistroEnum, {
    message: 'O tipo de registro é obrigatório.',
  }),
  
  // A data/hora é gerada no backend (new Date()), mas se o front envia para display:
  data_hora: z.coerce.date().optional(),
  
  // Coordenadas para formar a string 'localizacao'
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),

  // --- NOVO: Validação de Arquivo ---
  // Opcional no schema geral, mas o backend vai rejeitar se for Entrada e não tiver foto.
  foto: z.instanceof(File, { message: "A foto é inválida." }).optional()
});

export type CreateRegistroPontoFormData = z.infer<typeof createRegistroPontoSchema>;