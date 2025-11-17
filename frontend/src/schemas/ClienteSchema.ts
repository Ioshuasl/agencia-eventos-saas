import { z } from 'zod';
import { enderecoSchema } from './EnderecoSchema'; // Schema original
import { validarCPF } from '@/functions/validarCpf'; // Importa a validação de CPF
import { validarCNPJ } from '@/functions/validarCNPJ'; // Importa a validação de CNPJ
import { siglasUFs } from '@/constants/ufsBrasil'; // Importa as UFs

// 1. Estende o schema de endereço para adicionar a validação de UF
const novoEnderecoSchema = enderecoSchema.extend({
  // Garante que o CEP tem 8 dígitos (já que o unmask=true remove o traço)
  cep: z.string().min(8, { message: "O CEP deve ter 8 dígitos." }),

  estado: z.enum(siglasUFs, {
    message: "O estado (UF) é obrigatório.",
  })
});

// 2. Schema principal do Cliente
export const clienteSchema = z.object({
  nome_fantasia: z.string().min(1, { message: 'O nome fantasia é obrigatório.' }),
  razao_social: z.string().nullable().optional(),

  // 3. Adiciona validação de CNPJ
  cnpj: z.string()
    .min(14, { message: 'O CNPJ deve ter 14 dígitos.' })
    .refine(validarCNPJ, {
      message: 'O CNPJ informado é inválido.'
    }),

  // Garante que o telefone tem pelo menos 10 dígitos (unmask=true)
  telefone_empresa: z.string().min(10, { message: 'O telefone da empresa é obrigatório.' }),
  inscricao_estadual: z.string().nullable().optional(),
  inscricao_municipal: z.string().nullable().optional(),
  representante: z.string().min(1, { message: 'O nome do representante é obrigatório.' }),

  // 4. Adiciona validação de CPF (permitindo nulo/opcional)
  cpf_representante: z.string()
    .length(11, { message: 'O CPF do representante deve ter 11 dígitos.' })
    .nullable()
    .optional()
    .refine(val => !val || validarCPF(val), { // Valida apenas se preenchido
      message: "O CPF do representante é inválido."
    }),

  telefone_representante: z.string().min(10, { message: 'O telefone do representante é obrigatório.' }),

  // 5. Usa o novo schema de endereço
  endereco: novoEnderecoSchema,
});

export type ClienteFormData = z.infer<typeof clienteSchema>;