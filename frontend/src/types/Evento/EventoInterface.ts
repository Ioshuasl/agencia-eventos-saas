import { type PromotoraInterface } from '../Promotora/PromotoraInterface';
import { type FornecedorInterface } from '../Fornecedor/FornecedorInterface';
import { type ItemEventoInterface } from './ItemEventoInterface'; 
import { EventoStatusEnum } from '../../enum/EventoStatusEnum'; 
import { type ClienteInterface } from '../Cliente/ClienteInterface'; 
import { type UsuarioInterface } from '../Usuario/UsuarioInterface'; 
import type { TipoEventoInterface } from './TipoEventoInterface';
import type { LancamentoFinanceiroInterface } from '../Financeiro/LancamentoFinanceiroInterface';

export interface CampoRespostaInterface {
  id: number;
  label: string;
  tipo_campo?: string;
}

export interface RespostaFormularioInterface {
  id: number;
  campo_id: number;
  dia_trabalho_id: number;
  resposta: string;
  campo: CampoRespostaInterface;
}

export interface AjusteDiariaInterface {
  id: number;
  dia_trabalho_id: number;
  tipo: 'gasto_extra' | 'desconto' | string;
  descricao: string;
  valor: string; 
  createdAt: string; 
}

export interface DiariaPromotoraInterface {
  id: number;
  evento_promotora_id: number;
  data_trabalho: string; 
  cache_dia: number; 

  horario_inicio_previsto: string;
  horario_fim_previsto: string;
  permite_intervalo: boolean;
  tempo_intervalo_minutos: number | null;

  horario_entrada: string | null; 
  horario_saida: string | null; 
  horas_trabalhadas: string | null; 
  
  teve_intervalo: boolean;
  horario_inicio_intervalo: string | null;
  horario_fim_intervalo: string | null;

  ajustes: AjusteDiariaInterface[];
  respostas_formulario: RespostaFormularioInterface[];
}

export interface EventoPromotoraDetalheInterface {
  uniforme: any;
  uniforme_id: null | number;
  id: number;
  evento_id: number;
  promotora_id: number;
  data_pagamento: string | null;
  status_alocacao: string; 
  promotora: PromotoraInterface; 
  diarias: DiariaPromotoraInterface[]; 
}

export interface ItemEntregaFornecedorInterface {
  id: number;
  evento_fornecedor_id: number;
  nome_produto: string;
  data_hora_entrega: string; 
  entregue: boolean;
}

export interface EventoFornecedorDetalheInterface {
  id: number;
  evento_id: number;
  fornecedor_id: number;
  valor: string | null; 
  data_previsao_pagamento: string | null;
  observacao?: string | null;
  fornecedor: FornecedorInterface; 
  itens_entrega?: ItemEntregaFornecedorInterface[];
}

export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  tipo_campo: string;
  label: string;
  obrigatorio: boolean;
  opcoes?: string[] | null;
}

export interface FormularioInterface {
  id: number;
  tipo_evento_id: number;
  titulo: string;
  descricao: string | null;
  campos: CampoFormularioInterface[];
}

export interface EventoInterface {
  id: number;
  codigo: string | null;
  status: EventoStatusEnum;
  cliente_id: number;
  // Agora opcionais
  usuario_id: number | null;
  
  data: string; // Data de referência (obrigatória no backend)
  
  // Agora opcionais
  data_inicio: string | null; 
  data_fim: string | null;

  local_evento?: string | null;
  cidade_evento?: string | null;
  uf_evento?: string | null;

  observacoes?: string | null;

  // Agora opcional
  tipo_evento_id: number | null;
  tipo_evento?: TipoEventoInterface | null;

  manter_valor_manual?: boolean;
  valor: number;
  previsao_recebimento: string | null; 
  lucro: number | null;

  cliente?: ClienteInterface;
  usuario?: UsuarioInterface | null;
  itens?: ItemEventoInterface[];
  
  detalhesPromotoras?: EventoPromotoraDetalheInterface[];
  detalhesFornecedores?: EventoFornecedorDetalheInterface[];
  
  registros_ponto?: any[];
  fotos?: any[];

  lancamentos?: LancamentoFinanceiroInterface[];
}

export interface EventoAssociadoInterface {
  id: number;
  codigo: string;
  valor: number;
  tipo_evento: {
    nome: string; 
  }
}