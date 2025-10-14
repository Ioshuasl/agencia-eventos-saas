import { z } from 'zod';
import { enderecoSchema } from './EnderecoSchema';


// 2. Criamos o schema para o corpo da requisição de criação de cliente.
const createClienteBodySchema = z.object({
  nome_fantasia: z.string().min(1, { message: 'O nome fantasia é obrigatório.' }),
  razao_social: z.string().optional().nullable(),
  cnpj: z.string().min(14, { message: 'O CNPJ deve ter no mínimo 14 dígitos.' }),
  telefone_empresa: z.string().min(10, { message: 'O telefone da empresa é obrigatório.' }),
  representante: z.string().min(1, { message: 'O nome do representante é obrigatório.' }),
  cpf_representante: z.string().length(11, { message: 'O CPF do representante deve ter 11 dígitos.' }).optional().nullable(),
  telefone_representante: z.string().min(10, { message: 'O telefone do representante é obrigatório.' }),
  inscricao_estadual: z.string().optional().nullable(),
  inscricao_municipal: z.string().optional().nullable(),
  // Incluímos o schema de endereço como um objeto aninhado obrigatório.
  endereco: enderecoSchema,
});

// Schema completo para a rota de criação
export const createClienteSchema = z.object({
  body: createClienteBodySchema,
});

// Schema completo para a rota de atualização
export const updateClienteSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do cliente deve ser um número." }).transform(Number),
  }),
  // Usamos .partial() para tornar todos os campos do corpo opcionais na atualização.
  // Isso permite que o cliente atualize apenas o nome, ou apenas o endereço, por exemplo.
  body: createClienteBodySchema.partial(),
});