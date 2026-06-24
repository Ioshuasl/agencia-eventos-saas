export const DASHBOARD_WIDGET_TIPO = {
  FINANCEIRO_RESUMO: 'financeiro_resumo',
  EVENTOS_MES: 'eventos_mes',
  CURVA_CAIXA: 'curva_caixa',
  KPIS: 'kpis',
  PENDENCIAS: 'pendencias',
} as const;

export type DashboardWidgetTipo =
  (typeof DASHBOARD_WIDGET_TIPO)[keyof typeof DASHBOARD_WIDGET_TIPO];

export const DASHBOARD_WIDGET_TIPO_VALUES = Object.values(DASHBOARD_WIDGET_TIPO) as [
  DashboardWidgetTipo,
  ...DashboardWidgetTipo[],
];
