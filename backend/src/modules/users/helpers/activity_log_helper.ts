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
  EVENTOS_MEMBROS: 'eventos_membros',
  EVENTOS_FORNECEDORES: 'eventos_fornecedores',
  CENTROS_CUSTO: 'centros_custo',
  FORNECEDORES: 'fornecedores',
  FORNECEDORES_CONTATOS: 'fornecedores_contatos',
  FORNECEDORES_AVALIACOES: 'fornecedores_avaliacoes',
  CONFIGURACOES_EMPRESA: 'configuracoes_empresa',
  CONFIGURACOES_INTEGRACOES: 'configuracoes_integracoes',
  FUNCOES: 'funcoes',
  MEMBROS: 'membros',
  MEMBRO_TAGS: 'membro_tags',
  DIARIAS: 'diarias',
  PONTOS: 'pontos',
  RECEITAS: 'receitas',
  RECEITA_PARCELAS: 'receita_parcelas',
  DESPESAS: 'despesas',
  PAGAMENTOS_MEMBROS: 'pagamentos_membros',
  DESPESAS_RECORRENTES: 'despesas_recorrentes',
  PLANO_CONTAS_CATEGORIAS: 'plano_contas_categorias',
  NOTAS_FISCAIS: 'notas_fiscais',
  FORM_TEMPLATES: 'form_templates',
  FORM_VERSIONS: 'form_versions',
  FORM_RESPONSES: 'form_responses',
  CHECKLISTS: 'checklists',
  CHECKLIST_ITEMS: 'checklist_items',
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
