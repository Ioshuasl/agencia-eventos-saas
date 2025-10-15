import { type EnderecoInterface } from '../Endereco/EnderecoInterface';
import { type AvaliacaoInterface } from '../Avaliacao/AvaliacaoInterface';

export interface ClienteInterface {
  id: number;
  nome_fantasia: string;
  razao_social: string | null;
  cnpj: string;
  telefone_empresa: string;
  representante: string;
  cpf_representante: string | null;
  telefone_representante: string;
  inscricao_estadual: string | null;
  inscricao_municipal: string | null;
  saldo_residual: number;
  endereco_id: number;
  endereco?: EnderecoInterface; // Incluído em buscas detalhadas
  avaliacoes?: AvaliacaoInterface[]; // Incluído em buscas detalhadas
}