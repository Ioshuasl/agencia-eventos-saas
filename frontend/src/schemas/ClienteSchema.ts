// ClienteSchema.ts (Refatorado)
import { z } from 'zod';
import { enderecoSchema } from './EnderecoSchema';
import { validarCPF } from '@/functions/validarCpf'; 
import { validarCNPJ } from '@/functions/validarCNPJ'; 
import { siglasUFs } from '@/constants/ufsBrasil';

// 1. Estende o schema de endereço
const novoEnderecoSchema = enderecoSchema.extend({
  cep: z.string().min(8, { message: "O CEP deve ter 8 dígitos." }),
  estado: z.enum(siglasUFs, {
    message: "O estado (UF) é obrigatório.",
  })
});

// 2. Schema principal do Cliente
export const clienteSchema = z.object({
  nome_fantasia: z.string().min(1, { message: 'O nome fantasia é obrigatório.' }),
  razao_social: z.string().nullable().optional(),

  cnpj: z.string()
    .min(14, { message: 'O CNPJ deve ter 14 dígitos.' })
    .refine(validarCNPJ, {
      message: 'O CNPJ informado é inválido.'
    }),

  telefone_empresa: z.string().min(10, { message: 'O telefone da empresa é obrigatório.' }),
  inscricao_estadual: z.string().nullable().optional(),
  inscricao_municipal: z.string().nullable().optional(),
  
  representante: z.string().nullable().optional(), 

  // Validação de CPF (permitindo nulo/opcional)
  cpf_representante: z.string()
    .nullable()
    .optional()
    .refine(val => {
      if (!val) return true; // Passa se for null ou vazio
      
      const cleanedVal = val.replace(/\D/g, ''); // Limpa a string (se for preenchida)
      
      // Valida tamanho
      if (cleanedVal.length !== 11) {
        return false; // Falha se não tiver 11 dígitos
      }
      
      // Valida CPF
      return validarCPF(cleanedVal); 

    }, {
      message: "O CPF do representante é inválido ou não possui 11 dígitos."
    }),

  telefone_representante: z.string().nullable().optional(),
  
  endereco: novoEnderecoSchema,
});

export type ClienteFormData = z.infer<typeof clienteSchema>;