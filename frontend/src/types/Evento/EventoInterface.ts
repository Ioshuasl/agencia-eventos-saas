// --- Assumindo que estas interfaces existem nos caminhos importados ---
import { type PromotoraInterface } from '../Promotora/PromotoraInterface';
import { type FornecedorInterface } from '../Fornecedor/FornecedorInterface';
import { type ItemEventoInterface } from './ItemEventoInterface'; 
import { EventoStatusEnum } from '../../enum/EventoStatusEnum'; 
import { type ClienteInterface } from '../Cliente/ClienteInterface'; 
import { type UsuarioInterface } from '../Usuario/UsuarioInterface'; 

// -------------------------------------------------------------------
// (INTERFACE ATUALIZADA)
// Define a estrutura para 'respostas_formulario.campo'
// -------------------------------------------------------------------
export interface CampoRespostaInterface {
  id: number;
  label: string;
  tipo_campo?: string; // <-- Essencial para formatar a resposta. 
                       // Assumindo que este campo vem da API, conforme JSON anterior.
}

// -------------------------------------------------------------------
// (INTERFACE ATUALIZADA)
// Define a estrutura para o array 'respostas_formulario' dentro de 'diarias'
// -------------------------------------------------------------------
export interface RespostaFormularioInterface {
  id: number;
  campo_id: number;
  dia_trabalho_id: number;
  resposta: string;
  campo: CampoRespostaInterface;
}

// -------------------------------------------------------------------
// (INTERFACE ATUALIZADA - Sem alteração nesta parte)
// Define a estrutura para o array 'ajustes' dentro de 'diarias'
// -------------------------------------------------------------------
export interface AjusteDiariaInterface {
  id: number;
  dia_trabalho_id: number;
  tipo: 'gasto_extra' | 'desconto' | string;
  descricao: string;
  valor: string; 
  createdAt: string; 
}

// -------------------------------------------------------------------
// (INTERFACE ATUALIZADA - Sem alteração nesta parte)
// Define a estrutura para o array 'diarias' dentro de 'detalhesPromotoras'
// -------------------------------------------------------------------
export interface DiariaPromotoraInterface {
  id: number;
  evento_promotora_id: number;
  data_trabalho: string; 
  horario_entrada: string | null; 
  horario_saida: string | null; 
  horas_trabalhadas: string | null; 
  cache_dia: string; 
  ajustes: AjusteDiariaInterface[];
  respostas_formulario: RespostaFormularioInterface[]; // <-- Já estava aqui
}


// -------------------------------------------------------------------
// (INTERFACE ATUALIZADA - Sem alteração nesta parte)
// types/Evento/EventoPromotoraDetalheInterface.ts
// -------------------------------------------------------------------
export interface EventoPromotoraDetalheInterface {
  id: number;
  evento_id: number;
  promotora_id: number;
  data_pagamento: string | null;
  status_alocacao: string; 
  promotora: PromotoraInterface; 
  diarias: DiariaPromotoraInterface[]; 
}


// -------------------------------------------------------------------
// (INTERFACE ATUALIZADA - Sem alteração nesta parte)
// types/Evento/EventoFornecedorDetalheInterface.ts
// -------------------------------------------------------------------
export interface EventoFornecedorDetalheInterface {
  id: number;
  evento_id: number;
  fornecedor_id: number;
  item_descricao: string | null;
  valor: string | null; 
  data_pagamento: string | null;
  fornecedor: FornecedorInterface; 
}

// -------------------------------------------------------------------
// (INTERFACE ATUALIZADA - Sem alteração nesta parte)
// Define a estrutura para o novo array 'formularios' na raiz do Evento
// -------------------------------------------------------------------
export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  tipo_campo: string;
  label: string;
  obrigatorio: boolean;
  opcoes?: string[] | null; // Adicionado para consistência
}

export interface FormularioInterface {
  id: number;
  evento_id: number;
  titulo: string;
  descricao: string | null; // JSON mais recente tem string, não null
  campos: CampoFormularioInterface[];
}


// -------------------------------------------------------------------
// (INTERFACE PRINCIPAL ATUALIZADA - Sem alteração nesta parte)
// types/Evento/EventoInterface.ts
// -------------------------------------------------------------------
export interface EventoInterface {
  id: number;
  codigo: string | null;
  status: EventoStatusEnum;
  cliente_id: number;
  usuario_id: number;
  data: string; 
  data_inicio: string; 
  data_fim: string | null; 
  tipo_evento: string;
  
  valor: string;
  valor_recebido: string | null;
  previsao_recebimento: string | null; 
  valor_promotoras: string | null;
  previsao_pagamento: string | null; 
  lucro: string | null;

  cliente?: ClienteInterface;
  usuario?: UsuarioInterface;
  itens?: ItemEventoInterface[];
  
  detalhesPromotoras?: EventoPromotoraDetalheInterface[];
  detalhesFornecedores?: EventoFornecedorDetalheInterface[];
  
  registros_ponto?: any[];
  fotos?: any[];
  formularios?: FormularioInterface[];
}