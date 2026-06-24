import type { FornecedorAvaliacaoPublic } from './fornecedor_avaliacao_interface.js';

export interface FornecedorHistoricoEventoParticipacao {
  id: number;
  evento_id: number;
  evento_nome: string;
  evento_status: string;
  descricao: string;
  custo: number;
  rota_entrega: string | null;
  area: string | null;
}

export interface FornecedorHistoricoPublic {
  fornecedor_id: number;
  quantidade_projetos: number;
  nota_media: number | null;
  avaliacoes: FornecedorAvaliacaoPublic[];
  eventos: FornecedorHistoricoEventoParticipacao[];
}
