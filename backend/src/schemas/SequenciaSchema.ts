import { z } from 'zod';

// Schema para os parâmetros de rota (ex: /api/sequencias/evento)
const paramsSchema = z.object({
  nome: z.string().min(1, { message: 'O nome da sequência é obrigatório.' }),
});

// Schema para o corpo (body) da requisição de CRIAÇÃO
const createSequenciaBodySchema = z.object({
  nome: z.string().min(1, { message: 'O nome é obrigatório.' }),
  proximo_valor: z.number({ message: 'O próximo valor deve ser um número.' })
    .int({ message: 'O próximo valor deve ser um inteiro.' })
    .positive({ message: 'O próximo valor deve ser positivo.' }),
});

// Schema para o corpo (body) da requisição de ATUALIZAÇÃO
// (Permite atualizar apenas o valor)
const updateSequenciaBodySchema = z.object({
  proximo_valor: z.number({ message: 'O próximo valor deve ser um número.' })
    .int({ message: 'O próximo valor deve ser um inteiro.' })
    .positive({ message: 'O próximo valor deve ser positivo.' }),
});


// Exportações dos schemas para as rotas
export const createSequenciaSchema = z.object({
  body: createSequenciaBodySchema,
});

export const updateSequenciaSchema = z.object({
  params: paramsSchema,
  body: updateSequenciaBodySchema,
});

export const paramSequenciaSchema = z.object({
  params: paramsSchema,
});