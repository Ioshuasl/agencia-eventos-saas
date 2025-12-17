import { Op, Transaction } from 'sequelize';
import { addDays, addWeeks, addMonths, addYears } from 'date-fns';
import sequelize from '../../config/database';

import { 
  LancamentoFinanceiro, 
  Cliente, 
  Promotora, 
  Fornecedor, 
  Evento, 
  CategoriaFinanceira,
  Recorrencia 
} from '../../models';

import { LancamentoFinanceiroCreationInterface } from '../../interfaces/Financeiro/LancamentoFinanceiroInterface';
import { CategoriaEntidadeEnum } from '../../enum/CategoriaEntidadeEnum';
import { LancamentoTipoEnum } from '../../enum/LancamentoTipoEnum';
import { LancamentoStatusEnum } from '../../enum/LancamentoStatusEnum';
import { UnidadeTempoEnum } from '../../enum/UnidadeTempoEnum';

// Interface auxiliar para o Payload de entrada (O que vem do Front)
interface LancamentoInputDTO extends LancamentoFinanceiroCreationInterface {
  // Objeto opcional com as regras de recorrência
  recorrencia?: {
    ativar: boolean;
    intervalo: number;       // Ex: 5
    unidade: UnidadeTempoEnum; // Ex: 'dias'
    ocorrencias: number;     // Ex: 2
  };
}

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
      {
        model: CategoriaFinanceira,
        as: 'categoria_financeira',
        attributes: ['id', 'nome']
      },
      // Inclui dados da recorrência pai se houver
      {
        model: Recorrencia,
        as: 'recorrencia',
        attributes: ['id', 'descricao', 'intervalo_recorrencia', 'unidade_tempo', 'total_ocorrencias']
      }
    ];
  }

  /**
   * Cria um novo lançamento financeiro (Simples ou Recorrente).
   */
  async createLancamento(data: LancamentoInputDTO, transactionExternal?: Transaction) {
    // Se não vier transação de fora, a gente cria uma aqui para garantir integridade
    const t = transactionExternal || await sequelize.transaction();
    const commitLocalTransaction = !transactionExternal; // Só comita se a transação foi criada aqui

    try {
      const { categoria_entidade, entidade_id, categoria_financeira_id, recorrencia } = data;

      // 1. Validações Prévias (Categoria e Entidades)
      if (categoria_financeira_id) {
        const catExiste = await CategoriaFinanceira.findByPk(categoria_financeira_id, { transaction: t });
        if (!catExiste) throw new Error(`Categoria Financeira ID ${categoria_financeira_id} não encontrada.`);
      }

      if (entidade_id) {
        let entidadeExiste = null;
        if (categoria_entidade === CategoriaEntidadeEnum.Cliente) {
          entidadeExiste = await Cliente.findByPk(entidade_id, { transaction: t });
        } else if (categoria_entidade === CategoriaEntidadeEnum.Promotora) {
          entidadeExiste = await Promotora.findByPk(entidade_id, { transaction: t });
        } else if (categoria_entidade === CategoriaEntidadeEnum.Fornecedor) {
          entidadeExiste = await Fornecedor.findByPk(entidade_id, { transaction: t });
        }

        if (!entidadeExiste && categoria_entidade !== CategoriaEntidadeEnum.OutrosLancamentos) {
          throw new Error(`A entidade do tipo '${categoria_entidade}' com ID ${entidade_id} não foi encontrada.`);
        }
      }

      // Regra: Se não tem entidade, vira 'OutrosLancamentos'
      if (!entidade_id && !categoria_entidade) {
        data.categoria_entidade = CategoriaEntidadeEnum.OutrosLancamentos;
      }

      let resultado;

      // ==========================================================
      // LÓGICA DE RECORRÊNCIA
      // ==========================================================
      if (recorrencia && recorrencia.ativar && recorrencia.ocorrencias > 1) {
        
        // 2. Cria a Regra Pai (Recorrencia)
        const novaRecorrencia = await Recorrencia.create({
          descricao: data.descricao,
          intervalo_recorrencia: recorrencia.intervalo,
          unidade_tempo: recorrencia.unidade,
          total_ocorrencias: recorrencia.ocorrencias,
          valor_base: data.valor,
          data_inicio: data.data_vencimento || new Date(),
          ativa: true
        }, { transaction: t });

        const parcelasParaCriar: any[] = [];
        const dataInicial = new Date(data.data_vencimento!);

        // 3. Loop para gerar os filhos
        for (let i = 0; i < recorrencia.ocorrencias; i++) {
          
          let novaDataVencimento = new Date(dataInicial);

          // Calcula a data baseada no índice (i) e intervalo
          // Usamos a data inicial como âncora para evitar desvios de dias (ex: problema do dia 31)
          const fatorMultiplicacao = i * recorrencia.intervalo;

          if (i > 0) { // A primeira parcela (i=0) mantém a data original
            switch (recorrencia.unidade) {
              case UnidadeTempoEnum.DIAS:
                novaDataVencimento = addDays(dataInicial, fatorMultiplicacao);
                break;
              case UnidadeTempoEnum.SEMANAS:
                novaDataVencimento = addWeeks(dataInicial, fatorMultiplicacao);
                break;
              case UnidadeTempoEnum.MESES:
                novaDataVencimento = addMonths(dataInicial, fatorMultiplicacao);
                break;
              case UnidadeTempoEnum.ANOS:
                novaDataVencimento = addYears(dataInicial, fatorMultiplicacao);
                break;
            }
          }

          parcelasParaCriar.push({
            ...data,
            // Sobrescreve campos específicos da parcela
            recorrencia_id: novaRecorrencia.id,
            data_vencimento: novaDataVencimento,
            // Formata a descrição: "Aluguel (1/12)"
            descricao: `${data.descricao} (${i + 1}/${recorrencia.ocorrencias})`,
            // Opcional: Se for criar tudo como pendente, ok.
            status: data.status || LancamentoStatusEnum.Pendente
          });
        }

        // 4. Bulk Create (Performance Otimizada)
        const lancamentosCriados = await LancamentoFinanceiro.bulkCreate(parcelasParaCriar, { transaction: t });
        
        resultado = {
          mensagem: "Recorrência gerada com sucesso",
          recorrencia: novaRecorrencia,
          total_lancamentos: lancamentosCriados.length
        };

      } else {
        // ==========================================================
        // LÓGICA DE LANÇAMENTO ÚNICO (LEGADO)
        // ==========================================================
        resultado = await LancamentoFinanceiro.create(data, { transaction: t });
      }

      // Se nós criamos a transação, nós comitamos.
      if (commitLocalTransaction) await t.commit();

      return resultado;

    } catch (error: any) {
      // Se deu erro e a transação é nossa, rollback em tudo (Recorrencia e Lançamentos)
      if (commitLocalTransaction) await t.rollback();
      
      console.error("Erro ao criar lançamento financeiro:", error);
      // Retorna erro estruturado ou lança exceção dependendo do seu padrão de API
      throw new Error(error.message || "Erro desconhecido ao criar lançamento.");
    }
  }

  /**
   * Busca todos os lançamentos (Mantido, apenas atualizando includes)
   */
  async findAllLancamentos(filtros: any = {}) {
    try {
      const where: any = {};
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      // 1. Filtros Básicos (Tipo, Categoria, Recorrência, Entidades)
      // Aplicamos direto no 'where' pois devem ser respeitados em qualquer cenário
      if (filtros.tipo) where.tipo = filtros.tipo;
      if (filtros.categoria_financeira_id) where.categoria_financeira_id = filtros.categoria_financeira_id;
      if (filtros.recorrencia_id) where.recorrencia_id = filtros.recorrencia_id;
      // Adicione outros filtros de entidade se existirem (cliente_id, etc.)

      // 2. Lógica de Status
      // Se o usuário pediu especificamente "atrasado", a regra é estrita.
      if (filtros.status === 'atrasado') {
        where.status = LancamentoStatusEnum.Pendente;
        where.data_vencimento = { [Op.lt]: hoje };
      } 
      else if (filtros.status) {
        // Se pediu 'pendente', 'pago', etc., aplicamos o filtro.
        where.status = filtros.status;
      }

      // 3. Lógica de Data Inteligente (Range + Atrasados)
      if (filtros.data_vencimento_inicio && filtros.data_vencimento_fim) {
        
        // Verificamos se faz sentido injetar os atrasados.
        // Se o usuário quer ver 'Pagos' ou 'Cancelados', não faz sentido mostrar contas atrasadas pendentes.
        // Mostramos atrasados se: Status for 'Pendente' OU Status for 'Todos' (undefined).
        const deveMostrarAtrasados = !filtros.status || filtros.status === LancamentoStatusEnum.Pendente;
        
        // Se o filtro já for 'atrasado', não precisamos dessa lógica (já foi tratado no passo 2)
        const naoEhFiltroAtrasadoEspecifico = filtros.status !== 'atrasado';

        if (deveMostrarAtrasados && naoEhFiltroAtrasadoEspecifico) {
          // AQUI ESTÁ A MÁGICA:
          // Buscamos: (Está no período) OU (Está Pendente E Vencido)
          where[Op.or] = [
            {
              // Condição 1: Respeita o filtro de data do usuário
              data_vencimento: {
                [Op.between]: [filtros.data_vencimento_inicio, filtros.data_vencimento_fim]
              }
            },
            {
              // Condição 2: Força a exibição de atrasados antigos
              status: LancamentoStatusEnum.Pendente,
              data_vencimento: { [Op.lt]: hoje }
            }
          ];
        } else {
          // Comportamento padrão (ex: filtro de 'Pagos' ou filtro explicito de 'Atrasados')
          // Apenas aplica o range de data normalmente
           // Nota: Se for 'atrasado', o passo 2 já definiu 'lt: hoje', então aqui talvez refinemos ou ignoramos.
           // Mas para 'pago'/'cancelado', o range é mandatório.
           if (filtros.status !== 'atrasado') {
             where.data_vencimento = {
               [Op.between]: [filtros.data_vencimento_inicio, filtros.data_vencimento_fim]
             };
           }
        }
      }

      // Prepara filtros para os somatórios (Headers)
      // Nota: Os somatórios devem refletir o que está sendo listado ou o total geral pendente?
      // Geralmente, em dashboards financeiros, o topo mostra o total pendente GERAL, independente do filtro de data da tabela.
      // Se quiser que os totais respeitem o filtro da tabela, use {...where}. 
      // Abaixo, mantive o padrão de "Pendente Geral" para os cards de topo, mas você pode ajustar.
      const whereReceberPendente = { 
        tipo: LancamentoTipoEnum.Receber, 
        status: LancamentoStatusEnum.Pendente 
      };
      const wherePagarPendente = { 
        tipo: LancamentoTipoEnum.Pagar, 
        status: LancamentoStatusEnum.Pendente 
      };
      // Se quiser que os cards obedeçam aos filtros de tipo/categoria, descomente:
      // if (filtros.categoria_financeira_id) { whereReceberPendente.categoria_financeira_id = ... }

      const [lancamentos, total_receber_pendente, total_pagar_pendente] = await Promise.all([
        LancamentoFinanceiro.findAll({
          where,
          include: this.getStandardIncludes(),
          // Ordenação: Atrasados primeiro, depois data cronológica
          order: [['data_vencimento', 'ASC']],
        }),
        LancamentoFinanceiro.sum('valor', { where: whereReceberPendente }),
        LancamentoFinanceiro.sum('valor', { where: wherePagarPendente })
      ]);

      // 4. Tratamento Visual (Campo Calculado)
      const lancamentosFormatados = lancamentos.map((l) => {
        const item = l.toJSON() as any;
        const dataVenc = new Date(item.data_vencimento);
        
        const isAtrasado = item.status === LancamentoStatusEnum.Pendente && dataVenc < hoje;

        if (isAtrasado) {
          item.status = 'atrasado'; 
        }

        item.is_atrasado = isAtrasado;
        
        let nomeEntidade = 'N/A';
        if (item.cliente) nomeEntidade = item.cliente.nome_fantasia || item.cliente.razao_social;
        else if (item.promotora) nomeEntidade = item.promotora.nome;
        else if (item.fornecedor) nomeEntidade = item.fornecedor.nome;
        
        item.entidade_resumo = {
          tipo: item.categoria_entidade,
          nome: nomeEntidade
        };

        return item;
      });

      return {
        lancamentos: lancamentosFormatados,
        somas: {
          total_receber_pendente: total_receber_pendente || 0,
          total_pagar_pendente: total_pagar_pendente || 0
        }
      };

    } catch (error: any) {
      console.error("Erro ao buscar lançamentos:", error);
      return { error: true, message: error.message };
    }
  }

  async findLancamentoById(id: number) {
    try {
      const lancamento = await LancamentoFinanceiro.findByPk(id, {
        include: this.getStandardIncludes()
      });
      return lancamento;
    } catch (error: any) {
      return { error: true, message: error.message };
    }
  }

  async updateLancamento(id: number, data: Partial<LancamentoInputDTO>) {
    try {
      if (data.categoria_financeira_id) {
         const catExiste = await CategoriaFinanceira.findByPk(data.categoria_financeira_id);
         if (!catExiste) throw new Error(`Categoria Financeira ID ${data.categoria_financeira_id} não encontrada.`);
      }

      // IMPORTANTE:
      // Se atualizar um lançamento que pertence a uma recorrência, você deve decidir a regra de negócio.
      // Por enquanto, atualizamos apenas o lançamento filho individualmente.
      
      const [updated] = await LancamentoFinanceiro.update(data, { where: { id } });
      if (updated) {
        return this.findLancamentoById(id);
      }
      throw new Error('Lançamento não encontrado.');
    } catch (error: any) {
      return { error: true, message: error.message };
    }
  }

  async deleteLancamento(id: number) {
    try {
      // Ao deletar, não deletamos a Recorrencia Pai automaticamente, 
      // pois pode ser apenas uma parcela cancelada.
      const deleted = await LancamentoFinanceiro.destroy({ where: { id } });
      if (deleted) {
        return { message: "Lançamento deletado com sucesso." };
      }
      throw new Error('Lançamento não encontrado.');
    } catch (error: any) {
      return { error: true, message: error.message };
    }
  }
}

export default new LancamentoFinanceiroController();