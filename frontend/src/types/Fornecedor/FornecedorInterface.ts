import { type EnderecoInterface } from '../Endereco/EnderecoInterface';
import type { EventoAssociadoInterface } from '../Evento/EventoInterface';

export interface FornecedorInterface {
  id: number;
  nome: string;
  cnpj: string;
  telefone: string;
  endereco_id: number;
  endereco?: EnderecoInterface;

  eventos_associados?: EventoAssociadoInterface[];
}