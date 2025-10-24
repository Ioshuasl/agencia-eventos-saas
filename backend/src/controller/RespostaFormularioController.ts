import sequelize from '../config/database';
import { 
  RespostaFormulario, 
  CampoFormulario, 
  DiaTrabalhoPromotora,
  EventoPromotora
} from '../models';

type RespostaPayload = {
  campo_id: number;
  resposta: string;
};

type BulkRespostasPayload = {
  dia_trabalho_id: number; // <-- Alterado de evento_id e promotora_id
  respostas: RespostaPayload[];
};

class RespostaFormularioController {
  /**
     * Verifica se uma promotora logada tem permissão para acessar uma diária de trabalho.
     * Retorna a diária se a permissão for válida, senão lança um erro.
     */

  /**
   * Cria múltiplas respostas de um formulário para uma diária de trabalho específica.
   */
  async createBulkRespostas(data: BulkRespostasPayload) {
    const t = await sequelize.transaction();
    try {
      // 1. Alterado para buscar a diária
      const { dia_trabalho_id, respostas } = data;

      // 2. Validações básicas
      if (!respostas || respostas.length === 0) {
        throw new Error('Nenhuma resposta foi enviada.');
      }
      
      // 3. Valida a existência da diária de trabalho
      const diaTrabalho = await DiaTrabalhoPromotora.findByPk(dia_trabalho_id);
      if (!diaTrabalho) {
        throw new Error(`Diária de trabalho com ID ${dia_trabalho_id} não encontrada.`);
      }
      // 4. Validações de Evento e Promotora removidas (não são mais necessárias aqui)

      // 5. Prepara os dados para inserção em massa (com a chave correta)
      const dadosParaCriar = respostas.map(r => ({
        ...r,
        dia_trabalho_id: dia_trabalho_id, // <-- Chave estrangeira corrigida
      }));

      // 6. Insere todas as respostas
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
   * Busca todas as respostas de uma diária de trabalho específica.
   */
  async findRespostasByDiaTrabalho(dia_trabalho_id: number) {
    try {
      const respostas = await RespostaFormulario.findAll({
        // 1. Condição 'where' corrigida para buscar pela diária
        where: { dia_trabalho_id: dia_trabalho_id },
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