import { z } from 'zod';
import { TipoChavePixEnum } from '../enum/TipoChavePixEnum';
import { enderecoSchema } from './EnderecoSchema';
import { PromotoraStatusAlocacaoEnum } from '../enum/PromotoraStatusAlocacaoEnum';

const experienciaSchema = z.object({
  experiencia_id: z.number().positive(),
  tempo_em_meses: z.number().int().nonnegative().optional().nullable(), // Agora aceita vazio ou nulo
});

const createPromotoraBodySchema = z.object({
  nome: z.string().min(1, { message: 'O nome é obrigatório.' }),
  cpf: z.string().length(11, { message: 'O CPF deve ter 11 dígitos.' }),
  instagram: z.string().nullable().optional(),
  telefone: z.string().min(10, { message: 'O telefone é obrigatório.' }),
  username: z.string().min(3, { message: 'O username deve ter no mínimo 3 caracteres.' }),
  senha: z.string().min(6, { message: 'A senha deve ter no mínimo 6 caracteres.' }),

  data_nascimento: z.coerce.date({
    message: "A data de nascimento é obrigatória e deve ser válida.",
  }),

  altura: z.coerce.number()
    .min(100, { message: 'Altura inválida (mínimo 100cm).' })
    .max(250, { message: 'Altura inválida.' }),

  manequim: z.coerce.number()
    .int({ message: "O manequim deve ser um número inteiro." })
    .min(32, { message: "O manequim mínimo aceito é 32." })
    .max(60, { message: "O manequim máximo aceito é 60." }),

  possui_carro: z.boolean(),
  possui_moto: z.boolean(),
  tipo_chave_pix: z.nativeEnum(TipoChavePixEnum, { message: 'Tipo de chave PIX inválido.' }),
  chave_pix: z.string().min(1, { message: 'A chave PIX é obrigatória.' }),
  endereco: enderecoSchema,
  experiencias: z.array(experienciaSchema).optional(),
});

export const createPromotoraSchema = z.object({
  body: createPromotoraBodySchema,
});

export const updatePromotoraSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID da promotora deve ser um número." }).transform(Number),
  }),
  body: createPromotoraBodySchema.partial(),
});

export const loginPromotoraSchema = z.object({
  body: z.object({
    identificador: z.string().min(1, { message: 'O identificador (Username ou CPF) é obrigatório.' }),
    senha: z.string().min(1, { message: 'A senha é obrigatória.' }),
  }),
});

export const responderConviteSchema = z.object({
  body: z.object({
    status: z.enum([
      PromotoraStatusAlocacaoEnum.CONFIRMED,
      PromotoraStatusAlocacaoEnum.NOT_CONFIRMED
    ])
  })
});

// NOVO: Schema para validar a deleção de foto da galeria
export const deleteFotoGaleriaSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID da promotora deve ser numérico." }).transform(Number).optional(),
    fotoId: z.string().regex(/^\d+$/, { message: "O ID da foto deve ser numérico." }).transform(Number),
  })
});