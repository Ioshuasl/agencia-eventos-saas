import { LancamentoFinanceiro, Cliente, Promotora, Fornecedor } from '../models';
import { LancamentoFinanceiroCreationInterface } from '../interfaces/LancamentoFinanceiroInterface';
import { CategoriaEntidadeEnum } from '../interfaces/CategoriaEntidadeEnum';
import { Op, Transaction } from 'sequelize';

class LancamentoFinanceiroController {

  /**
   * Cria um novo lançamento financeiro.
   */
  async createLancamento(data: LancamentoFinanceiroCreationInterface, transaction?: Transaction) {
    try {
      const { categoria_entidade, entidade_id } = data;

      // 1. Valida a existência da entidade polimórfica, se aplicável
      if (entidade_id) {
        let entidadeExiste = null;
        if (categoria_entidade === CategoriaEntidadeEnum.Cliente) {
          entidadeExiste = await Cliente.findByPk(entidade_id);
        } else if (categoria_entidade === CategoriaEntidadeEnum.Promotora) {
          entidadeExiste = await Promotora.findByPk(entidade_id);
        } else if (categoria_entidade === CategoriaEntidadeEnum.Fornecedor) {
          entidadeExiste = await Fornecedor.findByPk(entidade_id);
        }
        
        if (!entidadeExiste && categoria_entidade !== CategoriaEntidadeEnum.OutrosLancamentos) {
          throw new Error(`A entidade do tipo '${categoria_entidade}' com ID ${entidade_id} não foi encontrada.`);
        }
      }

      // 2. Cria o lançamento
      const novoLancamento = await LancamentoFinanceiro.create(data, { transaction });
      return novoLancamento;

    } catch (error: any) {
      console.error("Erro ao criar lançamento financeiro:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca todos os lançamentos, com possibilidade de filtros.
   */
  async findAllLancamentos(filtros: any = {}) {
    try {
      // Exemplo de como filtros poderiam ser aplicados (pode ser expandido)
      const where: any = {};
      if (filtros.status) where.status = filtros.status;
      if (filtros.tipo) where.tipo = filtros.tipo;
      if (filtros.data_vencimento_inicio && filtros.data_vencimento_fim) {
        where.data_vencimento = {
          [Op.between]: [filtros.data_vencimento_inicio, filtros.data_vencimento_fim]
        };
      }

      const lancamentos = await LancamentoFinanceiro.findAll({
        where,
        order: [['data_vencimento', 'DESC']],
      });
      return lancamentos;
    } catch (error: any) {
      console.error("Erro ao buscar lançamentos:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca um lançamento por ID.
   */
  async findLancamentoById(id: number) {
    try {
      const lancamento = await LancamentoFinanceiro.findByPk(id);
      return lancamento;
    } catch (error: any) {
      console.error(`Erro ao buscar lançamento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um lançamento financeiro (ex: marcar como pago).
   */
  async updateLancamento(id: number, data: Partial<LancamentoFinanceiroCreationInterface>) {
    try {
      const [updated] = await LancamentoFinanceiro.update(data, { where: { id } });
      if (updated) {
        return this.findLancamentoById(id);
      }
      throw new Error('Lançamento não encontrado.');
    } catch (error: any) {
      console.error(`Erro ao atualizar lançamento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta um lançamento financeiro.
   */
  async deleteLancamento(id: number) {
    try {
      const deleted = await LancamentoFinanceiro.destroy({ where: { id } });
      if (deleted) {
        return { message: "Lançamento deletado com sucesso." };
      }
      throw new Error('Lançamento não encontrado.');
    } catch (error: any) {
      console.error(`Erro ao deletar lançamento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new LancamentoFinanceiroController();