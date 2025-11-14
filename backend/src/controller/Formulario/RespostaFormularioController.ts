// src/controller/RespostaFormularioController.ts

import sequelize from '../../config/database';
import { 
  RespostaFormulario, 
  CampoFormulario, 
  DiaTrabalhoPromotora,
  EventoPromotora
} from '../../models';

type RespostaPayload = {
  campo_id: number;
  resposta: string;
};

type BulkRespostasPayload = {
  dia_trabalho_id: number;
  respostas: RespostaPayload[];
};

class RespostaFormularioController {

  // ================== FUNÇÃO DE VERIFICAÇÃO ADICIONADA ==================
  /**
   * Verifica se uma promotora logada tem permissão para acessar uma diária de trabalho.
   * Retorna a diária se a permissão for válida, senão lança um erro.
   */
  private async verificarPermissaoDiaria(
    dia_trabalho_id: number, 
    promotora_id_logada: number
  ): Promise<DiaTrabalhoPromotora> {
    
    const diaTrabalho = await DiaTrabalhoPromotora.findByPk(dia_trabalho_id, {
      include: [{
        model: EventoPromotora,
        as: 'alocacao',
        attributes: ['promotora_id']
      }]
    });

    if (!diaTrabalho) {
      throw new Error('Diária de trabalho não encontrada.');
    }

    // Verifica se a promotora logada é a "dona" desta diária
    // @ts-ignore
    if (diaTrabalho.alocacao.promotora_id !== promotora_id_logada) {
      throw new Error('Acesso negado. Você não tem permissão para responder formulários para esta diária.');
    }

    return diaTrabalho;
  }
  // ======================================================================

  /**
   * Cria múltiplas respostas de um formulário para uma diária de trabalho específica.
   */
  async createBulkRespostas(
    data: BulkRespostasPayload,
    promotora_id_logada: number // <-- ADICIONADO
  ) {
    const t = await sequelize.transaction();
    try {
      const { dia_trabalho_id, respostas } = data;

      if (!respostas || respostas.length === 0) {
        throw new Error('Nenhuma resposta foi enviada.');
      }
      
      // ================== VERIFICAÇÃO ADICIONADA ==================
      // 1. Valida a existência da diária E a permissão da promotora
      await this.verificarPermissaoDiaria(dia_trabalho_id, promotora_id_logada);
      // ============================================================

      // (Validação antiga removida, pois 'verificarPermissaoDiaria' já faz isso)
      // const diaTrabalho = await DiaTrabalhoPromotora.findByPk(dia_trabalho_id);
      // if (!diaTrabalho) { ... }

      const dadosParaCriar = respostas.map(r => ({
        ...r,
        dia_trabalho_id: dia_trabalho_id,
      }));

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
    // ... (este método está correto, pois é usado pelo Admin com permissão)
    try {
      const respostas = await RespostaFormulario.findAll({
        where: { dia_trabalho_id: dia_trabalho_id },
        include: [{
          model: CampoFormulario,
          as: 'campo',
          attributes: ['label', 'tipo_campo'],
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