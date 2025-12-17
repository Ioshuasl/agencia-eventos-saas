import { LancamentoTipoEnum } from '../../enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../../enum/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../../enum/LancamentoStatusEnum';
import { UnidadeTempoEnum } from '../../enum/UnidadeTempoEnum';

export interface LancamentoFinanceiroInterface {
  id: number;
  codigo_evento: string | null;
  tipo: LancamentoTipoEnum;
  categoria_entidade: CategoriaEntidadeEnum;
  entidade_id: number | null;
  categoria_financeira_id: number | null;
  
  recorrencia_id: number | null;
  recorrencia?: {
    id: number;
    descricao: string;
    intervalo_recorrencia: number;
    unidade_tempo: UnidadeTempoEnum;
    total_ocorrencias: number;
    parcela_atual?: number; 
  } | null;

  descricao: string;
  valor: number;
  data_vencimento: string | null;
  data_liquidacao: string | null;
  status: LancamentoStatusEnum; // O Backend agora pode mandar 'atrasado' aqui visualmente
  forma_pagamento: string | null;
  usuario_lancamento: number | null;

  // --- NOVOS CAMPOS DO BACKEND (Opção 2) ---
  is_atrasado?: boolean; 
  entidade_resumo?: {
    tipo: string;
    nome: string;
  };
  // -----------------------------------------

  evento_id: number | null;
  evento_promotora_id: number | null;
  evento_fornecedor_id: number | null;

  evento?: {
    id: number;
    codigo: string;
  } | null;

  categoria_financeira?: {
    id: number;
    nome: string;
  } | null;

  // Mantemos esses para retrocompatibilidade ou edição, 
  // mas para listagem usaremos entidade_resumo
  cliente?: { id: number; nome_fantasia: string; razao_social: string | null; } | null;
  promotora?: { id: number; nome: string; } | null;
  fornecedor?: { id: number; nome: string; } | null;
}