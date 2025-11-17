import z from "zod";
import { TipoChavePixEnum } from "@/enum/TipoChavePixEnum";
import { enderecoSchema } from './EnderecoSchema';
import { siglasUFs } from '@/constants/ufsBrasil'; 
import { validarCPF } from '@/functions/validarCpf'; // <-- 1. Importa a função

// Schema para o payload de experiência
const experienciaPayloadSchema = z.object({
  experiencia_id: z.number().int().positive(),
  tempo_em_meses: z.number().int().positive().nullable().optional()
});

// Atualiza o schema de endereço para usar o enum de UFs
const novoEnderecoSchema = enderecoSchema.extend({
  estado: z.enum(siglasUFs, {
    message: "O estado (UF) é obrigatório.",
  })
});

export const promotoraSchema = z.object({
  nome: z.string().min(1, { message: 'O nome da promotora é obrigatório.' }),
  
  // --- CAMPO DE CPF REFATORADO ---
  cpf: z.string()
    .min(1, { message: 'O CPF é obrigatório.' })
    // 2. Adiciona a validação com .refine()
    .refine(validarCPF, {
      message: 'O CPF informado é inválido.' // Mensagem de erro se a função retornar false
    }),
  // --------------------------------

  instagram: z.string().optional(),
  telefone: z.string().min(10, { message: 'O telefone deve ter no mínimo 10 dígitos.' }),
  data_nascimento: z.string()
    .min(1, { message: "A data de nascimento é obrigatória." })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Formato de data inválido." }),
  username: z.string().min(1, { message: 'O nome de usuário é obrigatório.' }),
  senha: z.string().min(6, { message: 'A senha deve ter no mínimo 6 caracteres.' }).optional().or(z.literal('')),
  possui_carro: z.boolean(),
  possui_moto: z.boolean(),
  tipo_chave_pix: z.nativeEnum(TipoChavePixEnum, { message: 'Tipo de chave Pix inválido.' }),
  chave_pix: z.string().min(1, { message: 'A chave Pix é obrigatória.' }),
  endereco: novoEnderecoSchema, 
  experiencias: z.array(experienciaPayloadSchema).optional()
});

export type PromotoraFormData = z.infer<typeof promotoraSchema>;