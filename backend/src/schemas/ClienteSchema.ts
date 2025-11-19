import { z } from 'zod';
import { enderecoSchema } from './EnderecoSchema';


// 2. Criamos o schema para o corpo da requisição de criação de cliente.
const createClienteBodySchema = z.object({
  nome_fantasia: z.string().min(1, { message: 'O nome fantasia é obrigatório.' }),
  razao_social: z.string().optional().nullable(),
  cnpj: z.string().min(14, { message: 'O CNPJ deve ter no mínimo 14 dígitos.' }),
  telefone_empresa: z.string().min(10, { message: 'O telefone da empresa é obrigatório.' }),
  representante: z.string().optional().nullable(), 
  cpf_representante: z.string()
    .nullable()
    .optional()
    // Validação que cobre tamanho e validade, mas só se o campo for preenchido
    .refine(val => {
      if (!val) return true; // Permite null ou string vazia

      const cleanedVal = val.replace(/\D/g, '');
      
      // 1. Verifica se o tamanho é 11
      if (cleanedVal.length !== 11) {
        return false;
      }
      
    }, {
      message: "O CPF do representante é inválido ou não possui 11 dígitos."
    }),
  telefone_representante: z.string().optional().nullable(),
  inscricao_estadual: z.string().optional().nullable(),
  inscricao_municipal: z.string().optional().nullable(),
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