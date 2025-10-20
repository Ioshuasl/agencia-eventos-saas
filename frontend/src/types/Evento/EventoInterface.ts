import { EventoStatusEnum } from '../../enum/EventoStatusEnum';
import { type ClienteInterface } from '../Cliente/ClienteInterface';
import { type ItemEventoInterface } from './ItemEventoInterface';
import { type PromotoraInterface } from '../Promotora/PromotoraInterface';
import { type FornecedorInterface } from '../Fornecedor/FornecedorInterface';

export interface EventoInterface {
  id: number;
  codigo: string | null;
  status: EventoStatusEnum;
  cliente_id: number;
  usuario_id: number;
  data: string;
  data_inicio: string;
  data_fim: string;
  tipo_evento: string;
  valor: number;
  valor_recebido: number | null;
  previsao_recebimento: string | null;
  valor_promotoras: number | null;
  previsao_pagamento: string | null;
  lucro: number | null;
  cliente?: ClienteInterface;
  itens?: ItemEventoInterface[];
  promotoras?: PromotoraInterface[];
  fornecedores?: FornecedorInterface[];
}