import type { DashboardWidgetTipo } from '../enum/dashboard_widget_tipo_enum.js';

export interface DashboardWidgetAttributes {
  id: number;
  user_id: number;
  widget_tipo: DashboardWidgetTipo;
  posicao: number;
  visivel: boolean;
  config: Record<string, unknown> | null;
  created_at?: Date;
  updated_at?: Date;
}

export type DashboardWidgetResponse = Pick<
  DashboardWidgetAttributes,
  'widget_tipo' | 'posicao' | 'visivel' | 'config'
> & {
  id?: number;
};

export interface DashboardWidgetsLayoutResponse {
  widgets: DashboardWidgetResponse[];
}

export interface UpsertDashboardWidgetInput {
  widget_tipo: DashboardWidgetTipo;
  posicao: number;
  visivel: boolean;
  config?: Record<string, unknown> | null;
}
