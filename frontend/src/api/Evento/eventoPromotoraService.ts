import api from '../api';

// Tipo para os dados de atualização da participação
// Baseado no schema 'updateDetalhesSchema' e na descrição da rota
export type ParticipacaoUpdateData = {
  gastos?: number | null;
  descontos?: number | null;
  relatorio?: string | null;
  // Adicione outros campos que o 'updateDetalhesSchema' permitir
};

// Tipo para a resposta (a participação atualizada)
// (Estou inferindo os campos, ajuste conforme seu banco de dados)
export interface ParticipacaoEventoInterface {
  id: number; // O ID da participação
  evento_id: number;
  promotora_id: number;
  gastos: number | null;
  descontos: number | null;
  relatorio: string | null;
  
  // Você pode ter objetos aninhados dependendo do seu Controller
  // evento?: EventoInterface;
  // promotora?: PromotoraInterface;
}

/**
 * Atualiza os detalhes (gastos, descontos, relatório) de uma participação
 * de uma promotora em um evento.
 * Requer autenticação (a promotora só pode editar a si mesma).
 * * @param participacaoId O ID da tabela 'evento_promotora' (da participação).
 * @param data Os dados a serem atualizados (gastos, descontos, relatório).
 * @returns Uma Promise que resolve com o objeto da participação atualizada.
 */
export const updateParticipacaoEvento = async (
  participacaoId: number, 
  data: ParticipacaoUpdateData
): Promise<ParticipacaoEventoInterface> => {
  
  // Note que NÃO precisamos enviar o 'promotoraId'.
  // O backend já sabe quem é o usuário logado pelo token (req.user.id).
  
  const response = await api.put(`/participacoes-evento/${participacaoId}`, data); //
  return response.data;
};