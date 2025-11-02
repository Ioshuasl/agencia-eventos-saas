import { z } from 'zod';
import { enderecoSchema } from './EnderecoSchema';

export const clienteSchema = z.object({
  nome_fantasia: z.string().min(1, { message: 'O nome fantasia é obrigatório.' }),
  razao_social: z.string().nullable().optional(),
  cnpj: z.string().min(14, { message: 'O CNPJ deve ter no mínimo 14 dígitos.' }),
  telefone_empresa: z.string().min(10, { message: 'O telefone da empresa é obrigatório.' }),
  inscricao_estadual: z.string().nullable().optional(),
  inscricao_municipal: z.string().nullable().optional(),
  representante: z.string().min(1, { message: 'O nome do representante é obrigatório.' }),
  cpf_representante: z.string().length(11, { message: 'O CPF do representante deve ter 11 dígitos.' }).nullable().optional(),
  telefone_representante: z.string().min(10, { message: 'O telefone do representante é obrigatório.' }),
  endereco: enderecoSchema,
});

export type ClienteFormData = z.infer<typeof clienteSchema>;