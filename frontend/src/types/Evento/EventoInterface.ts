// --- Assumindo que estas interfaces existem nos caminhos importados ---
import { type PromotoraInterface } from '../Promotora/PromotoraInterface';
import { type FornecedorInterface } from '../Fornecedor/FornecedorInterface';
import { type ItemEventoInterface } from './ItemEventoInterface'; // Usado por EventoInterface
import { EventoStatusEnum } from '../../enum/EventoStatusEnum'; // Usado por EventoInterface
import { type ClienteInterface } from '../Cliente/ClienteInterface'; // Usado por EventoInterface
import { type UsuarioInterface } from '../Usuario/UsuarioInterface'; // Usado por EventoInterface


// -------------------------------------------------------------------
// (NOVA INTERFACE)
// Define a estrutura para o array 'diarias' dentro de 'detalhesPromotoras'
// -------------------------------------------------------------------
export interface DiariaPromotoraInterface {
  id: number;
  evento_promotora_id: number;
  data_trabalho: string; // String ISO Date
  horario_entrada: string | null; // String ISO DateTime
  horario_saida: string | null; // String ISO DateTime
  horas_trabalhadas: string | null; // ex: "8.00"
  cache_dia: string; // ex: "250.00"
  descricao_gasto_extra: string | null;
  valor_gasto_extra: string; // ex: "0.00"
  descricao_desconto: string | null;
  valor_desconto: string; // ex: "20.00"
  total_dia: string | null;
  respostas_formulario: any[]; // Manter como 'any' ou tipar se a estrutura for conhecida
}


// -------------------------------------------------------------------
// (INTERFACE ATUALIZADA)
// types/Evento/EventoPromotoraDetalheInterface.ts
// -------------------------------------------------------------------
export interface EventoPromotoraDetalheInterface {
  id: number;
  evento_id: number;
  promotora_id: number;
  data_pagamento: string | null;
  status_alocacao: string; // ex: "Confirmada"
  promotora: PromotoraInterface; // Objeto Promotora aninhado
  diarias: DiariaPromotoraInterface[]; // Array de Diarias aninhado
}


// -------------------------------------------------------------------
// (INTERFACE ATUALIZADA)
// types/Evento/EventoFornecedorDetalheInterface.ts
// -------------------------------------------------------------------
export interface EventoFornecedorDetalheInterface {
  id: number;
  evento_id: number;
  fornecedor_id: number;
  item_descricao: string | null;
  valor: string | null; // ex: "4000.00"
  data_pagamento: string | null;
  fornecedor: FornecedorInterface; // Objeto Fornecedor aninhado
}


// -------------------------------------------------------------------
// (INTERFACE PRINCIPAL ATUALIZADA)
// types/Evento/EventoInterface.ts
// -------------------------------------------------------------------
export interface EventoInterface {
  id: number;
  codigo: string | null;
  status: EventoStatusEnum;
  cliente_id: number;
  usuario_id: number;
  data: string; // String ISO
  data_inicio: string; // String ISO
  data_fim: string | null; // String ISO
  tipo_evento: string;
  
  // --- Valores (Números como Strings) ---
  valor: string;
  valor_recebido: string | null;
  previsao_recebimento: string | null; // String ISO
  valor_promotoras: string | null;
  previsao_pagamento: string | null; // String ISO
  lucro: string | null;

  // --- Associações (Objetos e Arrays) ---
  cliente?: ClienteInterface;
  usuario?: UsuarioInterface;
  itens?: ItemEventoInterface[];
  
  // --- Arrays Detalhados (Refatorados para o novo JSON) ---
  detalhesPromotoras?: EventoPromotoraDetalheInterface[];
  detalhesFornecedores?: EventoFornecedorDetalheInterface[];
  
  // Outros arrays do JSON
  registros_ponto?: any[];
  fotos?: any[];
}