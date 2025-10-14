import { z } from 'zod';

// Schema existente para relatórios que usam um ID de evento na URL
export const getRelatorioSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do evento deve ser um número." }).transform(Number),
  }),
});

// ---- NOVO SCHEMA ADICIONADO ----
// Schema para validar os query params do relatório de fluxo de caixa
export const getFluxoDeCaixaSchema = z.object({
  query: z.object({
    dataInicio: z.coerce.date({
      message: "A data de início é obrigatória.",
    }),
    dataFim: z.coerce.date({
      message: "A data final é obrigatória.",
    }),
  }).refine((data) => data.dataFim >= data.dataInicio, {
    message: "A data final não pode ser anterior à data de início.",
    path: ["dataFim"], // O erro será associado ao campo dataFim
  }),
});