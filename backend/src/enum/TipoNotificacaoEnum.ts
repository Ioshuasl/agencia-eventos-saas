export enum TipoNotificacaoEnum {
  // --- Fluxo de Orçamento ---
  ORCAMENTO_APROVADO = 'orcamento_aprovado',

  // --- Fluxo da Promotora (Alertas para a Profissional) ---
  PROMOTORA_PRE_SELECIONADA = 'promotora_pre_selecionada',
  PROMOTORA_LEMBRETE_AMANHA = 'promotora_lembrete_amanha', // NOVO (Separado de Equipe)
  PROMOTORA_CONTAGEM_REGRESSIVA = 'promotora_contagem_regressiva', // (Pode manter separado ou junto, depende da granularidade)

  // --- Fluxo da Equipe/Operacional (Alertas para Gestores) ---
  ESCALA_ALTERADA = 'escala_alterada',
  RESUMO_AMANHA_EQUIPE = 'resumo_amanha_equipe', // Apenas resumo para o grupo da empresa
  ALERTA_ATRASO_PONTO = 'alerta_atraso_ponto',
  REGISTRO_PONTO = 'registro_ponto',
  EVENTO_FOTOS_ENVIADAS = 'evento_fotos_enviadas',
  AJUSTE_DIARIA = 'ajuste_diaria',
  RELATORIO_FECHAMENTO = 'relatorio_fechamento', // Pós-evento

  // --- Fluxo Financeiro ---
  FINANCEIRO_DIARIO = 'financeiro_diario', // Apenas o relatório do dia
  FINANCEIRO_PREVENTIVO = 'financeiro_preventivo', // NOVO: Avisos de amanhã
  FINANCEIRO_SEMANAL = 'financeiro_semanal',
  
  // --- Fluxo de Cobrança/Atrasos ---
  CONTAS_VENCIDAS = 'contas_vencidas', // Relatório geral
  ALERTA_CONTAS_ATRASADAS = 'alerta_contas_atrasadas', // NOVO: O alerta crítico de "Isso já devia estar pago"
}