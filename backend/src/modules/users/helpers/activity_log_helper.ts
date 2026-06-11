import type { Request } from 'express';
import type { CreateActivityLogInput } from '../interfaces/user_activity_log_interface.js';
import { userActivityLogService } from '../services/user_activity_log_service.js';

export const ACTIVITY_ACAO = {
  LOGIN: 'login',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  DEACTIVATE: 'deactivate',
  ASSIGN: 'assign',
} as const;

export const ACTIVITY_ENTIDADE = {
  AUTH: 'auth',
  USERS: 'users',
  USUARIOS_ADMIN: 'usuarios_admin',
  CARGOS: 'cargos',
  ROLES: 'roles',
  PERMISSIONS: 'permissions',
  CLIENTES: 'clientes',
  CLIENTES_REPRESENTANTES: 'clientes_representantes',
  ORCAMENTOS: 'orcamentos',
  ORCAMENTO_ITENS: 'orcamento_itens',
  EVENTOS: 'eventos',
  EVENTOS_CRONOGRAMA: 'eventos_cronograma',
  EVENTOS_BUDGET: 'eventos_budget',
  CENTROS_CUSTO: 'centros_custo',
  FORNECEDORES: 'fornecedores',
  CONFIGURACOES_EMPRESA: 'configuracoes_empresa',
  FUNCOES: 'funcoes',
  MEMBROS: 'membros',
  MEMBRO_TAGS: 'membro_tags',
  RECEITAS: 'receitas',
  RECEITA_PARCELAS: 'receita_parcelas',
  DESPESAS: 'despesas',
} as const;

function getClientIp(req: Request): string | null {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0]?.trim() ?? null;
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(',')[0]?.trim() ?? null;
  }
  return req.ip ?? null;
}

type LogActivityInput = Omit<CreateActivityLogInput, 'user_id' | 'ip'> & {
  userId: number;
};

/**
 * Registra atividade de forma assíncrona — falhas não interrompem a requisição principal.
 */
export function logUserActivity(req: Request, data: LogActivityInput): void {
  void userActivityLogService
    .record({
      user_id: data.userId,
      acao: data.acao,
      entidade: data.entidade,
      entidade_id: data.entidade_id,
      metadata: data.metadata,
      ip: getClientIp(req),
    })
    .catch((error: unknown) => {
      if (process.env.NODE_ENV === 'development') {
        console.error('[activity_log] falha ao registrar:', error);
      }
    });
}
