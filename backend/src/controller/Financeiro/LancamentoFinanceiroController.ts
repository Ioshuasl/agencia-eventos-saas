import { Op, Transaction } from 'sequelize';
import { 
  LancamentoFinanceiro, 
  Cliente, 
  Promotora, 
  Fornecedor, 
  Evento, 
  CategoriaFinanceira // Novo Import
} from '../../models';
import { LancamentoFinanceiroCreationInterface } from '../../interfaces/Financeiro/LancamentoFinanceiroInterface';
import { CategoriaEntidadeEnum } from '../../enum/CategoriaEntidadeEnum';
import { LancamentoTipoEnum } from '../../enum/LancamentoTipoEnum';
import { LancamentoStatusEnum } from '../../enum/LancamentoStatusEnum';

class LancamentoFinanceiroController {

  private getStandardIncludes() {
    return [
      {
        model: Evento,
        as: 'evento',
        attributes: ['id', 'codigo']
      },
      {
        model: Cliente,
        as: 'cliente',
        attributes: ['id', 'nome_fantasia', 'razao_social']
      },
      {
        model: Promotora,
        as: 'promotora',
        attributes: ['id', 'nome']
      },
      {
        model: Fornecedor,
        as: 'fornecedor',
        attributes: ['id', 'nome']
      },
      // --- NOVO INCLUDE: Categoria Financeira ---
      {
        model: CategoriaFinanceira,
        as: 'categoria_financeira',
        attributes: ['id', 'nome']
      }
    ];
  }

  /**
   * Cria um novo lançamento financeiro.
   */
  async createLancamento(data: LancamentoFinanceiroCreationInterface, transaction?: Transaction) {
    try {
      const { categoria_entidade, entidade_id, categoria_financeira_id } = data;

      // 1. Validação da Nova Categoria (Opcional)
      if (categoria_financeira_id) {
        const catExiste = await CategoriaFinanceira.findByPk(categoria_financeira_id);
        if (!catExiste) {
          throw new Error(`Categoria Financeira ID ${categoria_financeira_id} não encontrada.`);
        }
      }

      // 2. Valida a existência da entidade polimórfica (Cliente, Promotora, Fornecedor), se aplicável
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

      // 3. Regra de Negócio: Se não tem entidade vinculada, define como 'OutrosLancamentos'
      // Isso é útil para contas avulsas como Aluguel, Luz, etc.
      if (!entidade_id && !categoria_entidade) {
          data.categoria_entidade = CategoriaEntidadeEnum.OutrosLancamentos;
      }

      // 4. Cria o lançamento
      const novoLancamento = await LancamentoFinanceiro.create(data, { transaction });
      return novoLancamento;

    } catch (error: any) {
      console.error("Erro ao criar lançamento financeiro:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca todos os lançamentos, com possibilidade de filtros.
   * Retorna também as somas totais de valores pendentes a receber e a pagar.
   */
  async findAllLancamentos(filtros: any = {}) {
    try {
      // 1. Constrói a cláusula 'where'
      const where: any = {};
      if (filtros.status) where.status = filtros.status;
      if (filtros.tipo) where.tipo = filtros.tipo;
      
      // Filtro por categoria (seja polimórfica ou financeira)
      if (filtros.categoria_financeira_id) {
        where.categoria_financeira_id = filtros.categoria_financeira_id;
      }

      if (filtros.data_vencimento_inicio && filtros.data_vencimento_fim) {
        where.data_vencimento = {
          [Op.between]: [filtros.data_vencimento_inicio, filtros.data_vencimento_fim]
        };
      }

      // 2. Define filtros para as somas (apenas pendentes)
      const whereReceberPendente = {
        ...where,
        tipo: LancamentoTipoEnum.Receber,
        status: LancamentoStatusEnum.Pendente
      };

      const wherePagarPendente = {
        ...where,
        tipo: LancamentoTipoEnum.Pagar,
        status: LancamentoStatusEnum.Pendente
      };

      // 3. Executa consultas em paralelo
      const [
        lancamentos,
        total_receber_pendente,
        total_pagar_pendente
      ] = await Promise.all([
        // Consulta 1: Lista detalhada com includes atualizados
        LancamentoFinanceiro.findAll({
          where,
          include: this.getStandardIncludes(),
          order: [['data_vencimento', 'DESC']],
        }),
        // Consultas de soma
        LancamentoFinanceiro.sum('valor', { where: whereReceberPendente }),
        LancamentoFinanceiro.sum('valor', { where: wherePagarPendente })
      ]);

      // 4. Retorno
      return {
        lancamentos,
        somas: {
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
      const lancamento = await LancamentoFinanceiro.findByPk(id, {
        include: this.getStandardIncludes()
      });
      return lancamento;
    } catch (error: any) {
      console.error(`Erro ao buscar lançamento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um lançamento financeiro.
   */
  async updateLancamento(id: number, data: Partial<LancamentoFinanceiroCreationInterface>) {
    try {
      // Opcional: Se estiver atualizando a categoria, validar se ela existe
      if (data.categoria_financeira_id) {
         const catExiste = await CategoriaFinanceira.findByPk(data.categoria_financeira_id);
         if (!catExiste) throw new Error(`Categoria Financeira ID ${data.categoria_financeira_id} não encontrada.`);
      }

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