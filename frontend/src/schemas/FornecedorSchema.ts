import { z } from 'zod';
import { enderecoSchema } from './EnderecoSchema'; 
import { validarCNPJ } from '@/functions/validarCNPJ'; 

export const fornecedorSchema = z.object({
  nome: z.string().min(1, { message: 'O nome do fornecedor é obrigatório.' }),
  
  cnpj: z.string()
    .min(14, { message: 'O CNPJ deve ter 14 dígitos.' })
    .refine(validarCNPJ, {
      message: 'O CNPJ informado é inválido.'
    }),
  
  telefone: z.string().min(10, { message: 'O telefone do fornecedor é obrigatório.' }),

  // Novo campo de validação
  categoriaFornecedor_id: z.number().nullable().optional(),
  
  endereco: enderecoSchema,
});

// Este tipo será usado no formulário e herda automaticamente o campo novo
export type FornecedorFormData = z.infer<typeof fornecedorSchema>;