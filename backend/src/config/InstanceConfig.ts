import { TipoNotificacaoEnum } from '../enum/TipoNotificacaoEnum';

// Nomes das instâncias configuradas na Evolution API
export const InstanciasWhatsapp = {
  COMERCIAL: "Oppus Comercial",
  FINANCEIRO: "Oppus Financeiro",
  SELECAO: "Oppus Seleção",
  DEFAULT: "Oppus Geral"
};

// Mapa de Roteamento: Qual notificação sai por qual cano?
export const RoteamentoNotificacoes: Record<TipoNotificacaoEnum, string> = {
  // Comercial
  [TipoNotificacaoEnum.ORCAMENTO_APROVADO]: InstanciasWhatsapp.COMERCIAL,

  // Operacional / Seleção
  [TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA]: InstanciasWhatsapp.SELECAO,
  [TipoNotificacaoEnum.ESCALA_ALTERADA]: InstanciasWhatsapp.SELECAO,
  [TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA]: InstanciasWhatsapp.SELECAO,
  [TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE]: InstanciasWhatsapp.SELECAO,
  [TipoNotificacaoEnum.REGISTRO_PONTO]: InstanciasWhatsapp.SELECAO, // Talvez RH queira ver
  [TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS]: InstanciasWhatsapp.SELECAO, // <-- ADICIONADO (Correção Erro 1)


  // Financeiro
  [TipoNotificacaoEnum.FINANCEIRO_DIARIO]: InstanciasWhatsapp.FINANCEIRO,
  [TipoNotificacaoEnum.FINANCEIRO_SEMANAL]: InstanciasWhatsapp.FINANCEIRO,
  [TipoNotificacaoEnum.CONTAS_VENCIDAS]: InstanciasWhatsapp.FINANCEIRO,
  [TipoNotificacaoEnum.RELATORIO_FECHAMENTO]: InstanciasWhatsapp.FINANCEIRO,
  [TipoNotificacaoEnum.AJUSTE_DIARIA]: InstanciasWhatsapp.FINANCEIRO, // <-- ADICIONADO (Correção Erro 1 - Geralmente envolve dinheiro)
  [TipoNotificacaoEnum.ALERTA_ATRASO_PONTO]: InstanciasWhatsapp.SELECAO // RH/Operacional
  ,
  [TipoNotificacaoEnum.PROMOTORA_LEMBRETE_AMANHA]: InstanciasWhatsapp.SELECAO,
  [TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO]: InstanciasWhatsapp.FINANCEIRO,
  [TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS]: InstanciasWhatsapp.FINANCEIRO
};

// Helper para descobrir a instância
export const getInstanciaPorTipo = (tipo: TipoNotificacaoEnum): string => {
  return RoteamentoNotificacoes[tipo] || InstanciasWhatsapp.DEFAULT;
};