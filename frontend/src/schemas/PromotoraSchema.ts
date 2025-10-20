import z from "zod";
import { TipoChavePixEnum } from "@/enum/TipoChavePixEnum";
import { enderecoSchema } from './EnderecoSchema'; // <-- Importe seu schema de endereço

// Schema para o payload de experiência, baseado no service
const experienciaPayloadSchema = z.object({
  experiencia_id: z.number().int().positive(),
  tempo_em_meses: z.number().int().positive().nullable().optional()
});

export const promotoraSchema = z.object({
  nome: z.string().min(1, { message: 'O nome da promotora é obrigatório.' }),
  cpf: z.string().length(11, { message: 'O CPF deve ter exatamente 11 dígitos.' }),
  instagram: z.string().optional(),
  telefone: z.string().min(10, { message: 'O telefone deve ter no mínimo 10 dígitos.' }),
  username: z.string().min(1, { message: 'O nome de usuário é obrigatório.' }),
  senha: z.string().min(6, { message: 'A senha deve ter no mínimo 6 caracteres.' }).optional().or(z.literal('')),

  possui_carro: z.boolean(),
  possui_moto: z.boolean(),
  
  tipo_chave_pix: z.nativeEnum(TipoChavePixEnum, { message: 'Tipo de chave Pix inválido.' }),
  chave_pix: z.string().min(1, { message: 'A chave Pix é obrigatória.' }),

  endereco: enderecoSchema,

  experiencias: z.array(experienciaPayloadSchema).optional()
});

export type PromotoraFormData = z.infer<typeof promotoraSchema>;