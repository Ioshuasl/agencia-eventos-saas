import { z } from 'zod';
import { TipoCampoEnum } from '../interfaces/TipoCampoEnum';

// Schema para um campo individual dentro do formulário
const campoSchema = z.object({
  tipo_campo: z.enum(TipoCampoEnum),
  label: z.string().min(1, { message: 'O label do campo é obrigatório.' }),
  obrigatorio: z.boolean().optional(),
});

const createFormularioBodySchema = z.object({
  evento_id: z.number().positive({ message: 'O ID do evento é obrigatório.' }),
  titulo: z.string().min(1, { message: 'O título é obrigatório.' }),
  descricao: z.string().optional().nullable(),
  // Adicionamos a validação para o array de campos (opcional)
  campos: z.array(campoSchema).optional(),
});

export const createFormularioSchema = z.object({
  body: createFormularioBodySchema,
});

// A lógica de atualização pode ser mais complexa se você quiser permitir
// a atualização de campos, mas por enquanto, vamos mantê-la focada nos dados do formulário.
export const updateFormularioSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do formulário deve ser um número." }).transform(Number),
  }),
  // O body para atualização não inclui os campos por padrão, para simplificar.
  body: createFormularioBodySchema.omit({ campos: true }).partial(),
});