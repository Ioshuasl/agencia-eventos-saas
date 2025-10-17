import { z } from 'zod';
import { enderecoSchema } from './EnderecoSchema';

// Criando o schema para validação do fornecedor
export const fornecedorSchema = z.object({
  nome: z.string().min(1, { message: 'O nome do fornecedor é obrigatório.' }),
  cnpj: z.string().min(14, { message: 'O CNPJ deve ter no mínimo 14 dígitos.' }),
  telefone: z.string().min(10, { message: 'O telefone do fornecedor é obrigatório.' }),
  endereco_id: z.number().int().positive({ message: 'O ID do endereço deve ser um número positivo.' }),
  endereco: enderecoSchema.optional(), // Endereço é opcional, conforme a interface
});

export type FornecedorFormData = z.infer<typeof fornecedorSchema>;