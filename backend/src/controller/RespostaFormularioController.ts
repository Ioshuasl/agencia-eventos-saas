import sequelize from '../config/database';
import { RespostaFormulario, Evento, Promotora, CampoFormulario, Formulario } from '../models';

// Tipo para os dados de entrada de uma única resposta
type RespostaPayload = {
  campo_id: number;
  resposta: string;
};

// Tipo para o corpo da requisição, contendo múltiplas respostas
type BulkRespostasPayload = {
  evento_id: number;
  promotora_id: number;
  respostas: RespostaPayload[];
};

class RespostaFormularioController {

  /**
   * Cria múltiplas respostas de um formulário para uma promotora em um evento.
   */
  async createBulkRespostas(data: BulkRespostasPayload) {
    const t = await sequelize.transaction();
    try {
      const { evento_id, promotora_id, respostas } = data;

      // 1. Validações básicas
      if (!respostas || respostas.length === 0) {
        throw new Error('Nenhuma resposta foi enviada.');
      }
      const evento = await Evento.findByPk(evento_id);
      if (!evento) throw new Error(`Evento com ID ${evento_id} não encontrado.`);

      const promotora = await Promotora.findByPk(promotora_id);
      if (!promotora) throw new Error(`Promotora com ID ${promotora_id} não encontrada.`);

      // 2. Prepara os dados para inserção em massa
      const dadosParaCriar = respostas.map(r => ({
        ...r,
        evento_id,
        promotora_id,
      }));

      // 3. Insere todas as respostas
      const novasRespostas = await RespostaFormulario.bulkCreate(dadosParaCriar, { transaction: t });

      await t.commit();
      return novasRespostas;
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao salvar respostas:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca todas as respostas de uma promotora para um evento específico.
   */
  async findRespostasByEventoAndPromotora(evento_id: number, promotora_id: number) {
    try {
      const respostas = await RespostaFormulario.findAll({
        where: { evento_id, promotora_id },
        include: [{
          model: CampoFormulario,
          as: 'campo',
          attributes: ['label', 'tipo_campo'], // Inclui o "título" da pergunta
        }],
        order: [['id', 'ASC']],
      });
      return respostas;
    } catch (error: any) {
      console.error("Erro ao buscar respostas:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new RespostaFormularioController();