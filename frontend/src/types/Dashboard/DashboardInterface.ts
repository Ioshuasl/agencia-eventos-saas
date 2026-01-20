export type PontoExecucao = {
  id: number;
  tipo: string;
  hora: string;
  localizacao: string;
  foto_evidencia?: string | null; // <--- NOVO
};

export type DetalheAjuste = {
  tipo: 'gasto_extra' | 'desconto';
  valor: number;
  descricao: string;
  comprovante?: string | null; // <--- NOVO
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
  horas_previstas: number | null; // O backend não estava mandando isso explicitamente antes, pode ser calculado ou removido se não usado
  // Adicione se o backend estiver mandando agora:
  permite_intervalo?: boolean;
  tempo_intervalo?: number | null;
};

export type EventoContexto = {
  local_evento: string;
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

export interface LancamentoFuturoItem {
  id: number;
  descricao: string;
  valor: string; 
  vencimento: string; 
  tipo: 'receber' | 'pagar' | 'outros';
  // Adicionado 'atrasado' ao union type
  status: 'pendente' | 'pago' | 'recebido' | 'cancelado' | 'atrasado'; 
  
  // Novo campo
  is_atrasado?: boolean;

  evento: string | null; 
  entidade: {
    tipo: 'cliente' | 'promotora' | 'fornecedor' | 'outros_lancamentos' | string;
    nome: string;
  };
}