import { TipoNotificacaoEnum } from "@/enum/TipoNotificacaoEnum";

export const NOTIFICACAO_OPCOES: Record<string, string> = {
  // --- Operacional / Equipe ---
  [TipoNotificacaoEnum.ORCAMENTO_APROVADO]: 'Orçamento Aprovado (PDF)',
  [TipoNotificacaoEnum.ESCALA_ALTERADA]: 'Aviso de Alteração de Escala',
  [TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE]: 'Resumo Diário da Equipe (Amanhã)',
  [TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS]: 'Envio de Fotos do Evento',
  [TipoNotificacaoEnum.AJUSTE_DIARIA]: 'Ajuste de Valor de Diária',
  [TipoNotificacaoEnum.REGISTRO_PONTO]: 'Notificação de Ponto (Entrada/Saída)',
  [TipoNotificacaoEnum.ALERTA_ATRASO_PONTO]: 'Alerta de Atraso no Ponto (Operacional)',

  // --- Promotora (Alertas Pessoais) ---
  [TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA]: 'Convite de Promotora (Pré-Seleção)',
  [TipoNotificacaoEnum.PROMOTORA_LEMBRETE_AMANHA]: 'Lembrete Diário Promotora (Amanhã)', // <--- NOVO
  [TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA]: 'Contagem Regressiva (Turno)',

  // --- Financeiro ---
  [TipoNotificacaoEnum.RELATORIO_FECHAMENTO]: 'Relatório Financeiro de Fechamento',
  [TipoNotificacaoEnum.FINANCEIRO_DIARIO]: 'Relatório Financeiro (Hoje)',
  [TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO]: 'Aviso Financeiro Preventivo (Amanhã)', // <--- NOVO
  [TipoNotificacaoEnum.FINANCEIRO_SEMANAL]: 'Relatório Financeiro Semanal (Previsão)',
  [TipoNotificacaoEnum.CONTAS_VENCIDAS]: 'Relatório de Contas Vencidas',
  [TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS]: 'Alerta Crítico de Contas Atrasadas', // <--- NOVO
};