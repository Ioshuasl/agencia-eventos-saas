import { z } from 'zod';
import { enderecoSchema } from './EnderecoSchema'; // Você já deve ter este schema

// Criando o schema para validação do *formulário* do fornecedor
export const fornecedorSchema = z.object({
  nome: z.string().min(1, { message: 'O nome do fornecedor é obrigatório.' }),
  cnpj: z.string().min(14, { message: 'O CNPJ deve ter no mínimo 14 dígitos.' }),
  telefone: z.string().min(10, { message: 'O telefone do fornecedor é obrigatório.' }),
  endereco: enderecoSchema, 
});

// Este tipo será usado no formulário
export type FornecedorFormData = z.infer<typeof fornecedorSchema>;