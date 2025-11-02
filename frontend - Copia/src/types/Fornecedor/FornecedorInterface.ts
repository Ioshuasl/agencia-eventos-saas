import { type EnderecoInterface } from '../Endereco/EnderecoInterface';

export interface FornecedorInterface {
  id: number;
  nome: string;
  cnpj: string;
  telefone: string;
  endereco_id: number;
  endereco?: EnderecoInterface;
}