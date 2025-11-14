// Imports existentes
import { LancamentoFinanceiro, Cliente, Promotora, Fornecedor } from '../../models';
import { LancamentoFinanceiroCreationInterface } from '../../interfaces/Financeiro/LancamentoFinanceiroInterface';
import { CategoriaEntidadeEnum } from '../../enum/CategoriaEntidadeEnum';
import { Op, Transaction } from 'sequelize';

// --- NOVOS IMPORTS ADICIONADOS ---
import { LancamentoTipoEnum } from '../../enum/LancamentoTipoEnum';
import { LancamentoStatusEnum } from '../../enum/LancamentoStatusEnum';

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
        if (categoria_entidade === CategoriaEntidadeEnum.Cliente) { //
          entidadeExiste = await Cliente.findByPk(entidade_id);
        } else if (categoria_entidade === CategoriaEntidadeEnum.Promotora) { //
          entidadeExiste = await Promotora.findByPk(entidade_id);
        } else if (categoria_entidade === CategoriaEntidadeEnum.Fornecedor) { //
          entidadeExiste = await Fornecedor.findByPk(entidade_id);
        }
        
        if (!entidadeExiste && categoria_entidade !== CategoriaEntidadeEnum.OutrosLancamentos) { //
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
   * --- ATUALIZADO ---
   * Agora também retorna as somas totais de valores pendentes a receber e a pagar.
   */
  async findAllLancamentos(filtros: any = {}) {
    try {
      // 1. Constrói a cláusula 'where' principal a partir dos filtros da requisição
      const where: any = {};
      if (filtros.status) where.status = filtros.status;
      if (filtros.tipo) where.tipo = filtros.tipo;
      if (filtros.data_vencimento_inicio && filtros.data_vencimento_fim) {
        where.data_vencimento = {
          [Op.between]: [filtros.data_vencimento_inicio, filtros.data_vencimento_fim]
        };
      }
      // (Você pode adicionar outros filtros aqui, ex: categoria_entidade)

      // 2. Define as 'where' clauses específicas para as somas
      // Elas REUTILIZAM os filtros principais (como data) e adicionam as condições fixas.
      const whereReceberPendente = {
        ...where,
        tipo: LancamentoTipoEnum.Receber, //
        status: LancamentoStatusEnum.Pendente //
      };

      const wherePagarPendente = {
        ...where,
        tipo: LancamentoTipoEnum.Pagar, //
        status: LancamentoStatusEnum.Pendente //
      };

      // 3. Executa todas as consultas em paralelo para máxima eficiência
      const [
        lancamentos,
        total_receber_pendente,
        total_pagar_pendente
      ] = await Promise.all([
        // Consulta 1: A lista de lançamentos
        LancamentoFinanceiro.findAll({
          where,
          order: [['data_vencimento', 'DESC']],
        }),
        // Consulta 2: Soma de 'receber' pendente
        LancamentoFinanceiro.sum('valor', { where: whereReceberPendente }),
        // Consulta 3: Soma de 'pagar' pendente
        LancamentoFinanceiro.sum('valor', { where: wherePagarPendente })
      ]);

      // 4. Retorna um objeto estruturado com os resultados
      return {
        lancamentos,
        somas: {
          // O '.sum()' retorna null se não houver resultados, então usamos '|| 0'
          total_receber_pendente: total_receber_pendente || 0,
          total_pagar_pendente: total_pagar_pendente || 0
        }
      };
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