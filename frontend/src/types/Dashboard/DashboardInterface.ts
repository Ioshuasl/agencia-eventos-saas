export type PontoExecucao = {
  id: number;
  tipo: string;
  hora: string;
  localizacao: string;
};

export type DetalheAjuste = {
  tipo: 'gasto_extra' | 'desconto';
  valor: number;
  descricao: string;
};

export type FinanceiroEstimado = {
  cache_base: string;
  extras: string;
  descontos: string;
  total_dia: string;
  detalhe_ajustes: DetalheAjuste[];
};

export type EscalaPlanejada = {
  id_diaria: number;
  entrada_prevista: string | null;
  saida_prevista: string | null;
  horas_previstas: number | null;
};

export type EventoContexto = {
  id: number;
  codigo: string;
  cliente: string;
  tipo: string;
  periodo: string;
};

export type PromotoraResumo = {
  id: number;
  nome: string;
  foto: string | null;
  telefone: string;
  instagram: string;
};

export interface EscalaDoDiaItem {
  promotora: PromotoraResumo;
  evento_contexto: EventoContexto;
  escala_planejada: EscalaPlanejada;
  financeiro_estimado: FinanceiroEstimado;
  execucao_ponto: PontoExecucao[];
}

// --- NOVOS TIPOS (FINANCEIRO) ---

export interface LancamentoFuturoItem {
  id: number;
  descricao: string;
  valor: string; // O backend envia decimal como string
  vencimento: string; // ISO Date
  tipo: 'receber' | 'pagar' | 'outros';
  status: 'pendente' | 'pago' | 'recebido' | 'cancelado';
  evento: string | null; // Código do evento
  entidade: {
    tipo: 'cliente' | 'promotora' | 'fornecedor' | 'outros_lancamentos';
    nome: string;
  };
}