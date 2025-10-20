import { z } from 'zod';

/**
 * Schema para validar os inputs de formulários que geram relatórios.
 */

/**
 * Schema para formulários que precisam apenas de um ID de evento para gerar um relatório.
 * Corresponde ao 'getRelatorioSchema' usado em rotas como 'relatorio-atividades'.
 */
export const getRelatorioSchema = z.object({
  eventoId: z.coerce.number({
    message: 'É necessário selecionar um evento.',
  }).int().positive('O ID do evento deve ser um número positivo.'),
});


/**
 * Schema para o formulário de relatório de Fluxo de Caixa.
 * Corresponde ao 'getFluxoDeCaixaSchema' do backend.
 */
export const getFluxoDeCaixaSchema = z.object({
  dataInicio: z.coerce.date({
    message: 'A data de início é obrigatória.',
  }),
  dataFim: z.coerce.date({
    message: 'A data de fim é obrigatória.',
  }),
}).refine(data => data.dataFim >= data.dataInicio, {
  message: 'A data de fim não pode ser anterior à data de início.',
  path: ['dataFim'], // Atribui o erro ao campo 'dataFim' no formulário
});


// Inferindo os tipos TypeScript a partir dos schemas para uso nos formulários
export type GetRelatorioFormData = z.infer<typeof getRelatorioSchema>;
export type GetFluxoDeCaixaFormData = z.infer<typeof getFluxoDeCaixaSchema>;
