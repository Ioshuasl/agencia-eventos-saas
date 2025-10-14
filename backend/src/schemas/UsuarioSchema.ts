import { z } from 'zod';

// Schema para a criação de um novo usuário
export const createUserSchema = z.object({
  body: z.object({
    nome: z
      .string()
      .min(1, { message: 'O nome é obrigatório.' })
      .min(3, { message: 'O nome deve ter no mínimo 3 caracteres.' }),
    email: z
      .string()
      .min(1, { message: 'O e-mail é obrigatório.' })
      .email({ message: 'Formato de e-mail inválido.' }),
    username: z
      .string()
      .min(1, { message: 'O username é obrigatório.' })
      .min(3, { message: 'O username deve ter no mínimo 3 caracteres.' }),
    senha: z
      .string()
      .min(1, { message: 'A senha é obrigatória.' })
      .min(6, { message: 'A senha deve ter no mínimo 6 caracteres.' }),
    cpf: z
      .string()
      .length(11, { message: 'O CPF deve ter exatamente 11 dígitos.' })
      .optional()
      .nullable(), // Permite que o campo seja nulo ou não enviado
  }),
});

// Schema para a rota de login
export const loginSchema = z.object({
  body: z.object({
    email: z
      .string()
      .min(1, { message: 'O e-mail é obrigatório.' })
      .email({ message: 'Formato de e-mail inválido.' }),
    senha: z
      .string()
      .min(1, { message: 'A senha é obrigatória.' }),
  }),
});

// Schema para a atualização de um usuário
export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do usuário deve ser um número." }).transform(Number),
  }),
  body: createUserSchema.shape.body.partial(), // Usa os mesmos campos da criação, mas torna todos opcionais
});

// Schema para adicionar permissão a um usuário
export const addUserPermissionSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do usuário deve ser um número." }).transform(Number),
  }),
  body: z.object({
    permissao_id: z.number({ message: 'O ID da permissão é obrigatório.' }).positive({ message: 'O ID da permissão deve ser um número positivo.' }),
  }),
});

// Schema para remover permissão de um usuário
export const removeUserPermissionSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do usuário deve ser um número." }).transform(Number),
    permissaoId: z.string().regex(/^\d+$/, { message: "O ID da permissão deve ser um número." }).transform(Number),
  }),
});