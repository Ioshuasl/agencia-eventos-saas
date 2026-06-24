import { z } from 'zod';

import { DASHBOARD_WIDGET_TIPO_VALUES } from '../enum/dashboard_widget_tipo_enum.js';

const dashboardWidgetInputSchema = z.object({
  widget_tipo: z.enum(DASHBOARD_WIDGET_TIPO_VALUES),
  posicao: z.coerce.number().int().positive('Posição deve ser um inteiro positivo'),
  visivel: z.boolean(),
  config: z.record(z.string(), z.unknown()).nullable().optional(),
});

export const updateDashboardWidgetsSchema = z
  .object({
    widgets: z.array(dashboardWidgetInputSchema).min(1, 'Informe ao menos um widget'),
  })
  .superRefine((data, ctx) => {
    const posicoes = data.widgets.map((widget) => widget.posicao);
    const tipos = data.widgets.map((widget) => widget.widget_tipo);

    const posicoesDuplicadas = posicoes.filter((posicao, index) => posicoes.indexOf(posicao) !== index);
    if (posicoesDuplicadas.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: 'Cada posição deve ser única no layout',
        path: ['widgets'],
      });
    }

    const tiposDuplicados = tipos.filter((tipo, index) => tipos.indexOf(tipo) !== index);
    if (tiposDuplicados.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: 'Cada tipo de widget deve aparecer apenas uma vez',
        path: ['widgets'],
      });
    }
  });

export type UpdateDashboardWidgetsSchema = z.infer<typeof updateDashboardWidgetsSchema>;
