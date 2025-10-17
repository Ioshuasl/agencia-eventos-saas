import { z } from 'zod';

// 1. Criamos um schema separado e reutilizável para o endereço.
//    Isso mantém o código limpo e organizado.
const enderecoSchema = z.object({
  logradouro: z.string().min(1, { message: 'O logradouro é obrigatório.' }),
  numero: z.string().min(1, { message: 'O número é obrigatório.' }),
  complemento: z.string().nullable().optional(), // Opcional e pode ser nulo
  bairro: z.string().min(1, { message: 'O bairro é obrigatório.' }),
  cidade: z.string().min(1, { message: 'A cidade é obrigatória.' }),
  estado: z.string().length(2, { message: 'O estado deve ter 2 caracteres (UF).' }),
  cep: z.string().min(8, { message: 'O CEP deve ter no mínimo 8 dígitos.' }),
});

// 2. Criamos o schema principal para os dados do cliente.
export const clienteSchema = z.object({
  // Dados da Empresa
  nome_fantasia: z.string().min(1, { message: 'O nome fantasia é obrigatório.' }),
  razao_social: z.string().nullable().optional(),
  cnpj: z.string().min(14, { message: 'O CNPJ deve ter no mínimo 14 dígitos.' }),
  telefone_empresa: z.string().min(10, { message: 'O telefone da empresa é obrigatório.' }),
  inscricao_estadual: z.string().nullable().optional(),
  inscricao_municipal: z.string().nullable().optional(),

  // Dados do Representante
  representante: z.string().min(1, { message: 'O nome do representante é obrigatório.' }),
  cpf_representante: z.string().length(11, { message: 'O CPF do representante deve ter 11 dígitos.' }).nullable().optional(),
  telefone_representante: z.string().min(10, { message: 'O telefone do representante é obrigatório.' }),
  
  // Aninhamos o schema de endereço
  endereco: enderecoSchema,
});

// 3. Exportamos um tipo TypeScript inferido do schema.
//    Isso será usado no nosso formulário para garantir a tipagem correta.
export type ClienteFormData = z.infer<typeof clienteSchema>;