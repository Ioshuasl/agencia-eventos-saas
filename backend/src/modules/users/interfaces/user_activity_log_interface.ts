/** Registro de auditoria em `user_activity_log`. */
export interface UserActivityLogAttributes {
  id: number;
  user_id: number;
  acao: string;
  entidade: string;
  entidade_id: number | null;
  metadata: Record<string, unknown> | null;
  ip: string | null;
  created_at?: Date;
}

export interface UserActivityLogUserSummary {
  id: number;
  email: string;
  username: string | null;
}

export interface UserActivityLogPublic extends UserActivityLogAttributes {
  user: UserActivityLogUserSummary;
}

export interface CreateActivityLogInput {
  user_id: number;
  acao: string;
  entidade: string;
  entidade_id?: number | null;
  metadata?: Record<string, unknown> | null;
  ip?: string | null;
}

export interface ListActivityLogFilters {
  user_id?: number;
  entidade?: string;
  acao?: string;
}
