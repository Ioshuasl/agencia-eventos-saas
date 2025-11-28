import { z } from 'zod';
import { TipoNotificacaoEnum } from '../enum/TipoNotificacaoEnum';

export const InstanciaSchema = z.object({
  body: z.object({
    nome_api: z.string().min(1, "O nome da instância não pode ser vazio"),

    numero_telefone: z.string().optional().or(z.literal('')),

    funcoes_vinculadas: z.array(z.nativeEnum(TipoNotificacaoEnum)).optional().default([]),

    ativa: z.boolean().optional().default(true)
  })

});

export const UpdateInstanciaSchema = InstanciaSchema.shape.body.partial()