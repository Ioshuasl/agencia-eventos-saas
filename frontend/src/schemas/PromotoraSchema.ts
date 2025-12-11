import z from "zod";
import { TipoChavePixEnum } from "@/enum/TipoChavePixEnum";
import { enderecoSchema } from './EnderecoSchema';
import { validarCPF } from '@/functions/validarCpf';
import { SituacaoPromotoraEnum } from "@/enum/SituacaoPromotoraEnum"; // <--- Import Novo

// Schema para o payload de experiência
const experienciaPayloadSchema = z.object({
  experiencia_id: z.number().int().positive(),
  tempo_em_meses: z.number().int().positive().nullable().optional()
});

export const promotoraSchema = z.object({
  nome: z.string().min(1, { message: 'O nome da promotora é obrigatório.' }),
  cpf: z.string()
    .min(1, { message: 'O CPF é obrigatório.' })
    .refine(validarCPF, {
      message: 'O CPF informado é inválido.'
    }),
  instagram: z.string().optional(),
  telefone: z.string().min(10, { message: 'O telefone deve ter no mínimo 10 dígitos.' }),
  data_nascimento: z.string()
    .min(1, { message: "A data de nascimento é obrigatória." })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Formato de data inválido." }),
  username: z.string().min(1, { message: 'O nome de usuário é obrigatório.' }),
  
  // Senha é opcional na edição (pode vir vazia), mas validada se preenchida
  senha: z.string().min(6, { message: 'A senha deve ter no mínimo 6 caracteres.' }).optional().or(z.literal('')),
  
  possui_carro: z.boolean(),
  possui_moto: z.boolean(),
  
  altura: z.coerce.number()
    .min(100, { message: 'Altura inválida (mínimo 100cm).' })
    .max(250, { message: 'Altura inválida.' }),
    
  manequim: z.coerce.number()
    .int({ message: "O manequim deve ser um número inteiro." })
    .min(32, { message: "O manequim mínimo aceito é 32." })
    .max(60, { message: "O manequim máximo aceito é 60." }),

  
  situacao: z.nativeEnum(SituacaoPromotoraEnum, { message: 'Selecione uma situação válida.'}).optional(),

  perfis: z.array(z.number(), { message: "Lista de IDs dos perfis vinculados" }).optional(),
  

  tipo_chave_pix: z.nativeEnum(TipoChavePixEnum, { message: 'Tipo de chave Pix inválido.' }),
  chave_pix: z.string().min(1, { message: 'A chave Pix é obrigatória.' }),
  
  endereco: enderecoSchema, 
  
  experiencias: z.array(experienciaPayloadSchema).optional()
});

export type PromotoraFormData = z.infer<typeof promotoraSchema>;