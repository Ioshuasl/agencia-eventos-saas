import { Avaliacao, Cliente, Promotora, Fornecedor } from '../../models';
import { AvaliacaoCreationInterface } from '../../interfaces/Avaliacao/AvaliacaoInterface';
import { AvaliacaoEntidadeEnum } from '../../enum/AvaliacaoEntidadeEnum';

class AvaliacaoController {

  /**
   * Cria uma nova avaliação para uma entidade (Cliente, Promotora ou Fornecedor).
   */
  async createAvaliacao(data: AvaliacaoCreationInterface) {
    try {
      const { entidade_tipo, entidade_id } = data;

      // 1. Verifica se a entidade que está sendo avaliada realmente existe.
      let entidadeExiste = null;
      if (entidade_tipo === AvaliacaoEntidadeEnum.Cliente) {
        entidadeExiste = await Cliente.findByPk(entidade_id);
      } else if (entidade_tipo === AvaliacaoEntidadeEnum.Promotora) {
        entidadeExiste = await Promotora.findByPk(entidade_id);
      } else if (entidade_tipo === AvaliacaoEntidadeEnum.Fornecedor) {
        entidadeExiste = await Fornecedor.findByPk(entidade_id);
      }

      if (!entidadeExiste) {
        throw new Error(`A entidade do tipo '${entidade_tipo}' com ID ${entidade_id} não foi encontrada.`);
      }

      // 2. Cria a avaliação no banco de dados.
      const novaAvaliacao = await Avaliacao.create(data);
      return novaAvaliacao;

    } catch (error: any) {
      console.error("Erro ao criar avaliação:", error);
      return { error: true, message: error.message || "Erro desconhecido ao criar avaliação." };
    }
  }

  // Nota: Geralmente, as avaliações não são listadas todas de uma vez, mas sim
  // no contexto da entidade avaliada (ex: ao buscar um cliente, vemos suas avaliações).
  // Por isso, um método findAll() pode não ser necessário aqui.
}

export default new AvaliacaoController();