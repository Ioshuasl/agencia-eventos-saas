import { type EnderecoInterface } from '../Endereco/EnderecoInterface';
import type { EventoAssociadoInterface } from '../Evento/EventoInterface';
import { type CategoriaFornecedor } from '../../api/Fornecedor/CategoriaService'; // Ajuste o caminho se necessário

export interface FornecedorInterface {
  id: number;
  nome: string;
  cnpj: string;
  telefone: string;
  
  // Novos campos de categoria
  categoriaFornecedor_id?: number | null;
  categoria?: CategoriaFornecedor;

  endereco_id: number;
  endereco?: EnderecoInterface;

  eventos_associados?: EventoAssociadoInterface[];
}