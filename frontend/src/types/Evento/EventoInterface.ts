// types/Evento/ItemEventoInterface.ts
import { type PromotoraInterface } from '../Promotora/PromotoraInterface';
import { type FornecedorInterface } from '../Fornecedor/FornecedorInterface';
import { type ItemEventoInterface } from './ItemEventoInterface';

// types/Evento/EventoPromotoraDetalheInterface.ts (NOVO ARQUIVO)
export interface EventoPromotoraDetalheInterface {
  id: number;
  evento_id: number;
  promotora_id: number;
  cache: string | null; // Assumindo que pode ser string "400.00"
  gastos_extras: string;
  descontos: string;
  valor_pago: string | null;
  data_pagamento: string | null;
  promotora: PromotoraInterface;
}

// types/Evento/EventoFornecedorDetalheInterface.ts (NOVO ARQUIVO)
export interface EventoFornecedorDetalheInterface {
  id: number;
  evento_id: number;
  fornecedor_id: number;
  item_descricao: string | null;
  valor: string | null;
  data_pagamento: string | null;
  fornecedor: FornecedorInterface;
}

// types/Evento/EventoInterface.ts (ATUALIZADO)
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';
import { type ClienteInterface } from '../Cliente/ClienteInterface';
import { type UsuarioInterface } from '../Usuario/UsuarioInterface'; // Adicionado

export interface EventoInterface {
  promotoras: any;
  fornecedores: any;
  id: number;
  codigo: string | null;
  status: EventoStatusEnum;
  cliente_id: number;
  usuario_id: number;
  data: string; // String ISO
  data_inicio: string; // String ISO
  data_fim: string | null; // String ISO
  tipo_evento: string;
  
  // --- MUDANÇA PRINCIPAL: NÚMEROS AGORA SÃO STRINGS ---
  valor: string;
  valor_recebido: string | null;
  previsao_recebimento: string | null; // String ISO
  valor_promotoras: string | null;
  previsao_pagamento: string | null; // String ISO
  lucro: string | null;

  // --- MUDANÇA PRINCIPAL: ASSOCIAÇÕES ---
  cliente?: ClienteInterface;
  usuario?: UsuarioInterface; // Adicionado
  itens?: ItemEventoInterface[];
  
  // Arrays antigos removidos
  // promotoras?: any[]; 
  // fornecedores?: any[];
  
  // Novos arrays detalhados
  detalhesPromotoras?: EventoPromotoraDetalheInterface[];
  detalhesFornecedores?: EventoFornecedorDetalheInterface[];
  
  // Outros arrays do JSON
  registros_ponto?: any[];
  fotos?: any[];
}