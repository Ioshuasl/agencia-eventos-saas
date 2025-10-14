import { EventoPromotora, Promotora } from '../models';

// Tipo para os dados de entrada de atualização
type UpdateDetalhesPayload = {
  gastos_extras?: number;
  descontos?: number;
  relatorio?: string;
};

class EventoPromotoraController {

  async updateDetalhes(eventoPromotoraId: number, promotoraId: number, data: UpdateDetalhesPayload) {
    try {
      // 1. Busca a participação para garantir que ela existe e pertence à promotora logada.
      const participacao = await EventoPromotora.findOne({
        where: {
          id: eventoPromotoraId,
          promotora_id: promotoraId,
        },
      });

      if (!participacao) {
        throw new Error('Participação no evento não encontrada ou não pertence a esta promotora.');
      }

      // 2. Atualiza a participação com os novos dados.
      await participacao.update(data);

      return participacao;

    } catch (error: any) {
      console.error("Erro ao atualizar detalhes da participação:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new EventoPromotoraController();