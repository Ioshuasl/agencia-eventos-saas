// src/constants/notificacoes.ts
import { TipoNotificacaoEnum } from "@/enum/TipoNotificacaoEnum";

export const NOTIFICACAO_OPCOES: Record<string, string> = {
  [TipoNotificacaoEnum.ORCAMENTO_APROVADO]: 'Orçamento Aprovado (PDF)',
  [TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA]: 'Convite de Promotora (Pré-Seleção)',
  [TipoNotificacaoEnum.ESCALA_ALTERADA]: 'Aviso de Alteração de Escala',
  [TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE]: 'Resumo Diário da Equipe (Amanhã)',
  [TipoNotificacaoEnum.LEMBRETE_CONTAGEM_REGRESSIVA]: 'Contagem Regressiva de Evento (6h, 1h)',
  [TipoNotificacaoEnum.REGISTRO_PONTO]: 'Notificação de Ponto (Entrada/Saída)',
  [TipoNotificacaoEnum.RELATORIO_FECHAMENTO]: 'Relatório Financeiro de Fechamento',
  [TipoNotificacaoEnum.FINANCEIRO_DIARIO]: 'Relatório Financeiro Diário (Contas do Dia)',
  [TipoNotificacaoEnum.FINANCEIRO_SEMANAL]: 'Relatório Financeiro Semanal (Previsão)',
  [TipoNotificacaoEnum.CONTAS_VENCIDAS]: 'Alerta de Contas Vencidas',
  // Novos tipos adicionados
  [TipoNotificacaoEnum.AJUSTE_DIARIA]: 'Ajuste de Valor de Diária',
  [TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS]: 'Envio de Fotos do Evento',
  [TipoNotificacaoEnum.ALERTA_ATRASO_PONTO]: 'Alerta de Atraso no Ponto',
};