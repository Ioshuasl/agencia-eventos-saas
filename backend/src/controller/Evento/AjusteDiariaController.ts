import sequelize from '../../config/database';
import { 
  AjusteDiaria, 
  DiaTrabalhoPromotora, 
  EventoPromotora 
} from '../../models';
import { AjusteDiariaCreationInterface } from '../../interfaces/Evento/AjusteDiariaInterface';
import { AjusteDiariaTipoEnum } from '../../enum/AjusteDiariaTipoEnum';

// Tipo para o payload de criação (sem 'id' ou 'dia_trabalho_id')
type AjustePayload = Omit<AjusteDiariaCreationInterface, 'id' | 'dia_trabalho_id'>;

class AjusteDiariaController {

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
    if ((diaTrabalho as any).alocacao.promotora_id !== promotora_id_logada) {
      throw new Error('Acesso negado. Você não tem permissão para modificar esta diária.');
    }

    return diaTrabalho;
  }

  /**
   * Cria um novo ajuste (gasto ou desconto) para uma diária de trabalho.
   * Apenas a promotora "dona" da diária pode criar um ajuste.
   */
  async createAjuste(
    data: AjustePayload, 
    dia_trabalho_id: number, 
    promotora_id_logada: number // <-- ID vindo do token JWT
  ) {
    const t = await sequelize.transaction();
    try {
      // 1. Verifica se a promotora logada pode alterar esta diária
      await this.verificarPermissaoDiaria(dia_trabalho_id, promotora_id_logada);

      // 2. Cria o ajuste
      const novoAjuste = await AjusteDiaria.create({
        ...data,
        dia_trabalho_id: dia_trabalho_id
      }, { transaction: t });

      await t.commit();
      return novoAjuste;
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar ajuste na diária:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca todos os ajustes (gastos e descontos) de uma diária de trabalho.
   * Apenas a promotora "dona" pode ver seus ajustes.
   */
  async findAjustesByDiaTrabalho(
    dia_trabalho_id: number, 
    promotora_id_logada: number // <-- ID vindo do token JWT
  ) {
    try {
      // 1. Verifica se a promotora logada pode ver esta diária
      await this.verificarPermissaoDiaria(dia_trabalho_id, promotora_id_logada);

      // 2. Busca os ajustes
      const ajustes = await AjusteDiaria.findAll({
        where: { dia_trabalho_id: dia_trabalho_id },
        order: [['createdAt', 'ASC']] // Ordena do mais antigo para o mais novo
      });
      return ajustes;
    } catch (error: any) {
      console.error("Erro ao buscar ajustes da diária:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta um ajuste (gasto ou desconto).
   * Apenas a promotora "dona" da diária pode deletar o ajuste.
   */
  async deleteAjuste(
    ajuste_id: number, 
    promotora_id_logada: number // <-- ID vindo do token JWT
  ) {
    const t = await sequelize.transaction();
    try {
      // 1. Busca o ajuste e verifica a permissão em uma única consulta
      const ajuste = await AjusteDiaria.findByPk(ajuste_id, {
        include: [{
          model: DiaTrabalhoPromotora,
          as: 'dia_trabalho',
          required: true,
          include: [{
            model: EventoPromotora,
            as: 'alocacao',
            required: true,
            where: { promotora_id: promotora_id_logada } // <-- Filtro de segurança
          }]
        }]
      });

      if (!ajuste) {
        throw new Error('Ajuste não encontrado ou você não tem permissão para deletá-lo.');
      }

      // 2. Deleta o ajuste
      await ajuste.destroy({ transaction: t });

      await t.commit();
      return { message: "Ajuste deletado com sucesso." };
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao deletar ajuste da diária:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new AjusteDiariaController();