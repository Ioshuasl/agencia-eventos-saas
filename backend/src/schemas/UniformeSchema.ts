import { z } from 'zod';

export const createUniformeSchema = z.object({
  body: z.object({
    nome: z.string().min(1, { message: 'O nome do uniforme é obrigatório.' }),
    parte_superior: z.string().optional().nullable(),
    parte_inferior: z.string().optional().nullable(),
    calcados: z.string().optional().nullable(),
    beleza_acessorios: z.string().optional().nullable(),
  }),
});

export const updateUniformeSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/).transform(Number),
  }),
  body: z.object({
    nome: z.string().min(1).optional(),
    parte_superior: z.string().optional().nullable(),
    parte_inferior: z.string().optional().nullable(),
    calcados: z.string().optional().nullable(),
    beleza_acessorios: z.string().optional().nullable(),
  }).partial(),
});