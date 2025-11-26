export type PontoExecucao = {
  id: number;
  tipo: string; // 'ENTRADA', 'SAIDA', etc.
  hora: string; // ISO String
  localizacao: string;
};

export type DetalheAjuste = {
  tipo: 'gasto_extra' | 'desconto';
  valor: number; // Vem como number do backend, mas cuidado se vier string '10.00'
  descricao: string;
};

export type FinanceiroEstimado = {
  cache_base: string; // O toFixed(2) no backend retorna string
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

// Interface Principal (o item da lista)
export interface EscalaDoDiaItem {
  promotora: PromotoraResumo;
  evento_contexto: EventoContexto;
  escala_planejada: EscalaPlanejada;
  financeiro_estimado: FinanceiroEstimado;
  execucao_ponto: PontoExecucao[];
}