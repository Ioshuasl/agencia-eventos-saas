import { TipoNotificacaoEnum } from '../enum/TipoNotificacaoEnum';

export interface IVariableDefinition {
  key: string;
  label: string;
  example: string;
}

export const NOTIFICATION_DEFINITIONS: Record<string, IVariableDefinition[]> = {
  [TipoNotificacaoEnum.ORCAMENTO_APROVADO]: [
    { key: 'clienteNome', label: 'Nome Cliente', example: 'Coca-Cola' },
    { key: 'tipoEventoNome', label: 'Tipo Evento', example: 'Degustação' }
  ],
  [TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA]: [
    { key: 'promotoraNome', label: 'Nome Promotora', example: 'Maria Silva' },
    { key: 'clienteNome', label: 'Nome Cliente', example: 'Ambev' },
    { key: 'tipoEventoNome', label: 'Tipo Evento', example: 'Blitz' },
    { key: 'listaDatas', label: 'Lista de Datas', example: '• 25/10 (08:00 - 12:00)' },
    { key: 'textoUniforme', label: 'Desc. Uniforme', example: 'Camiseta Branca' },
    { key: 'linkConfirmacao', label: 'Link Confirmação', example: 'https://app...' }
  ],
  [TipoNotificacaoEnum.ESCALA_ALTERADA]: [
    { key: 'promotoraNome', label: 'Nome Promotora', example: 'Ana' },
    { key: 'clienteNome', label: 'Nome Cliente', example: 'Samsung' },
    { key: 'tipoEventoNome', label: 'Tipo Evento', example: 'Feira' },
    { key: 'listaDatas', label: 'Novas Datas', example: '• 26/10 (09:00 - 18:00)' },
    { key: 'textoUniforme', label: 'Uniforme', example: 'Social Completo' }
  ],
  // Apenas variáveis da Equipe agora
  [TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE]: [
    { key: 'listaEventos', label: 'Lista Eventos', example: '• Cliente A - Blitz' },
    { key: 'totalEventos', label: 'Qtd Eventos', example: '5' }
  ],
  // NOVO TIPO (Separado da Equipe)
  [TipoNotificacaoEnum.PROMOTORA_LEMBRETE_AMANHA]: [
    { key: 'promotoraNome', label: 'Nome Promotora', example: 'Julia' },
    { key: 'clienteNome', label: 'Nome Cliente', example: 'Nestlé' },
    { key: 'tipoEventoNome', label: 'Tipo Evento', example: 'Ação' },
    { key: 'horarioInicio', label: 'Início', example: '08:00' },
    { key: 'horarioFim', label: 'Fim', example: '12:00' }
  ],
  [TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA]: [
    { key: 'promotoraNome', label: 'Nome Promotora', example: 'Carla' },
    { key: 'nomeEventoStr', label: 'Evento Completo', example: 'Nike - Corrida' },
    { key: 'tempoRestante', label: 'Tempo Restante', example: '1 hora' },
    { key: 'horaInicio', label: 'Hora Início', example: '14:00' },
    { key: 'linkApp', label: 'Link App', example: 'https://...' }
  ],
  [TipoNotificacaoEnum.REGISTRO_PONTO]: [
    { key: 'promotoraNome', label: 'Nome Promotora', example: 'Beatriz' },
    { key: 'tituloAcao', label: 'Título', example: 'Check-in Realizado ✅' },
    { key: 'descricaoAcao', label: 'Descrição', example: 'bateu o ponto de entrada' },
    { key: 'horaRegistro', label: 'Hora', example: '08:05' },
    { key: 'clienteNome', label: 'Cliente', example: 'Nestlé' }
  ],
  [TipoNotificacaoEnum.RELATORIO_FECHAMENTO]: [
    { key: 'clienteNome', label: 'Cliente', example: 'Fiat' },
    { key: 'valorRecebido', label: 'Recebido', example: 'R$ 5.000,00' },
    { key: 'lucroBruto', label: 'Lucro Bruto', example: 'R$ 2.000,00' },
    { key: 'impostos', label: 'Impostos', example: 'R$ 300,00' },
    { key: 'lucroLiquido', label: 'Lucro Líquido', example: 'R$ 1.700,00' }
  ],
  [TipoNotificacaoEnum.FINANCEIRO_DIARIO]: [
    { key: 'dataHoje', label: 'Data', example: '25/10/2025' },
    { key: 'corpoRelatorio', label: 'Relatório Completo', example: 'Contas a Pagar...' }
  ],
  // NOVO TIPO
  [TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO]: [
    { key: 'lista', label: 'Lista Contas', example: '🔴 R$ 100 - Energia' },
    { key: 'total', label: 'Total Previsto', example: 'R$ 100,00' }
  ],
  [TipoNotificacaoEnum.FINANCEIRO_SEMANAL]: [
    { key: 'periodo', label: 'Período', example: '25/10 a 30/10' },
    { key: 'corpoMensagem', label: 'Corpo Mensagem', example: 'Receber: R$ 500...' },
    { key: 'totalReceber', label: 'Total Receber', example: 'R$ 1.000,00' },
    { key: 'totalPagar', label: 'Total Pagar', example: 'R$ 500,00' }
  ],
  [TipoNotificacaoEnum.CONTAS_VENCIDAS]: [
    { key: 'listaVencidos', label: 'Lista Vencidos', example: '🔴 Aluguel - R$ 1000' }
  ],
  // NOVO TIPO
  [TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS]: [
    { key: 'lista', label: 'Lista Atraso', example: '🔴 Fornecedor X' },
    { key: 'total', label: 'Total Atrasado', example: 'R$ 1.000,00' }
  ],
  [TipoNotificacaoEnum.AJUSTE_DIARIA]: [
    { key: 'promotoraNome', label: 'Promotora', example: 'Fernanda' },
    { key: 'tipoAjuste', label: 'Tipo', example: 'Gasto Extra' },
    { key: 'valor', label: 'Valor', example: 'R$ 50,00' },
    { key: 'motivo', label: 'Motivo', example: 'Uber' },
    { key: 'textoComprovante', label: 'Texto Comprovante', example: 'Segue comprovante:' }
  ],
  [TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS]: [
    { key: 'promotoraNome', label: 'Promotora', example: 'Luana' },
    { key: 'clienteNome', label: 'Cliente', example: 'Adidas' },
    { key: 'tipoEventoNome', label: 'Tipo Evento', example: 'Lançamento' }
  ],
  [TipoNotificacaoEnum.ALERTA_ATRASO_PONTO]: [
    { key: 'promotoraNome', label: 'Promotora', example: 'Camila' },
    { key: 'minutosAtraso', label: 'Minutos', example: '15' },
    { key: 'acao', label: 'Ação Pendente', example: 'realizar o Check-in' },
    { key: 'emoji', label: 'Emoji', example: '⚠️' }
  ]
};

// Variantes específicas
// LIMPEZA: Removemos variantes que viraram tipos próprios
export const NOTIFICATION_VARIANTS: Record<string, { label: string; value: string }[]> = {
  PROMOTORA_PRE_SELECIONADA: [
    { label: 'Promotora', value: 'padrao' },
    { label: 'Equipe', value: 'equipe' }
  ],
  PROMOTORA_CONTAGEM_REGRESSIVA: [
    { label: 'Aviso Equipe', value: 'equipe' },
    { label: 'Lembrete (Promotora)', value: 'promotora_lembrete' },
    { label: 'Começa Agora (Promotora)', value: 'promotora_agora' }
  ],
  FINANCEIRO_DIARIO: [
    { label: 'Padrão', value: 'padrao' },
    { label: 'Sem Movimento Financeiro', value: 'sem_movimento' }
  ],
  FINANCEIRO_PREVENTIVO: [
     { label: 'Padrão', value: 'padrao' },
     { label: 'Apenas Pagar', value: 'preventivo_pagar' }, // Opcional, se quiser manter templates separados
     { label: 'Apenas Receber', value: 'preventivo_receber' }
  ],
  ALERTA_CONTAS_ATRASADAS: [
     { label: 'Padrão', value: 'padrao' },
     { label: 'Atraso Pagar', value: 'atraso_pagar' },
     { label: 'Atraso Receber', value: 'atraso_receber' }
  ]
};

// Helper Type para garantir segurança no NotificationService (Bonus)
export type NotificationPayload<T extends TipoNotificacaoEnum> = Record<
  // Extrai as keys do array de definição dinamicamente
  typeof NOTIFICATION_DEFINITIONS[T][number]['key'], 
  string | number
>;