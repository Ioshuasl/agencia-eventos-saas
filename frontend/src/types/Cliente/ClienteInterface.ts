// ClienteInterface.ts (Refatorado)
import { type EnderecoInterface } from '../Endereco/EnderecoInterface';
import { type AvaliacaoInterface } from '../Avaliacao/AvaliacaoInterface';
import type { EventoAssociadoInterface } from '../Evento/EventoInterface';

export interface ClienteInterface {
  id: number;
  nome_fantasia: string;
  razao_social: string | null;
  cnpj: string;
  telefone_empresa: string;
  representante: string | null; 
  cpf_representante: string | null;
  telefone_representante: string | null; 
  inscricao_estadual: string | null;
  inscricao_municipal: string | null;
  saldo_residual: number;
  endereco_id: number;
  endereco?: EnderecoInterface;
  avaliacoes?: AvaliacaoInterface[];
  eventos?: EventoAssociadoInterface[];
}