import { ProdutoFornecedor, Fornecedor } from '../../models'; 
import { ProdutoFornecedorCreationInterface } from '../../interfaces/Fornecedor/ProdutoFornecedorInterface';

class ProdutoFornecedorController {

  /**
   * Cria um novo produto associado a um fornecedor.
   * @param data Objeto contendo os dados do produto, incluindo 'fornecedor_id'.
   * @returns O produto recém-criado com seu fornecedor.
   */
  async createProduto(data: ProdutoFornecedorCreationInterface) {
    try {
      // Validação simples para garantir que o fornecedor_id foi passado
      if (!data.fornecedor_id) {
        throw new Error("O 'fornecedor_id' é obrigatório para criar um produto.");
      }

      // Verifica se o fornecedor existe
      const fornecedor = await Fornecedor.findByPk(data.fornecedor_id);
      if (!fornecedor) {
        throw new Error('Fornecedor não encontrado.');
      }
      
      const novoProduto = await ProdutoFornecedor.create(data);
      
      // Retorna o produto completo com seu fornecedor
      return this.findProdutoById(novoProduto.id);

    } catch (error: any) {
      console.error("Erro ao criar produto:", error);
      return { error: true, message: error.message || "Erro desconhecido ao criar produto." };
    }
  }

  /**
   * Busca todos os produtos, incluindo seus fornecedores.
   * @returns Um array de produtos.
   */
  async findAllProdutos() {
    try {
      const produtos = await ProdutoFornecedor.findAll({
        include: [{ model: Fornecedor, as: 'fornecedor' }], // Assume 'as: fornecedor' da associação
        order: [['nome_produto', 'ASC']],
      });
      return produtos;
    } catch (error: any) {
      console.error("Erro ao buscar produtos:", error);
      return { error: true, message: error.message || "Erro desconhecido ao buscar produtos." };
    }
  }

    /**
   * Busca todos os produtos de um fornecedor específico.
   * @param fornecedorId O ID do fornecedor.
   * @returns Um array de produtos daquele fornecedor.
   */
  async findProdutosByFornecedor(fornecedorId: number) {
    try {
      const produtos = await ProdutoFornecedor.findAll({
        where: { fornecedor_id: fornecedorId },
        include: [{ model: Fornecedor, as: 'fornecedor' }],
        order: [['nome_produto', 'ASC']],
      });
      return produtos;
    } catch (error: any) {
      console.error(`Erro ao buscar produtos do fornecedor ${fornecedorId}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca um produto específico pelo ID, incluindo seu fornecedor.
   * @param id O ID do produto.
   * @returns O objeto do produto ou null se não for encontrado.
   */
  async findProdutoById(id: number) {
    try {
      const produto = await ProdutoFornecedor.findByPk(id, {
        include: [
          { model: Fornecedor, as: 'fornecedor' },
        ],
      });
      return produto;
    } catch (error: any) {
      console.error(`Erro ao buscar produto com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um produto.
   * @param id O ID do produto.
   * @param data Objeto com os dados a serem atualizados.
   * @returns O produto atualizado.
   */
  async updateProduto(id: number, data: Partial<ProdutoFornecedorCreationInterface>) {
    try {
      const produto = await ProdutoFornecedor.findByPk(id);
      if (!produto) {
        throw new Error('Produto não encontrado.');
      }

      // Previne a alteração do 'fornecedor_id' por este método
      if (data.fornecedor_id && data.fornecedor_id !== produto.fornecedor_id) {
         console.warn(`Tentativa de alterar 'fornecedor_id' no updateProduto. ID: ${id}. Esta operação não é permitida por este método.`);
         delete data.fornecedor_id; // Remove a tentativa de alteração
      }

      await ProdutoFornecedor.update(data, { where: { id } });
      return this.findProdutoById(id);

    } catch (error: any) {
      console.error(`Erro ao atualizar produto com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao atualizar produto." };
    }
  }

  /**
   * Deleta um produto.
   * @param id O ID do produto a ser deletado.
   * @returns Uma mensagem de sucesso.
   */
  async deleteProduto(id: number) {
    try {
      const produto = await ProdutoFornecedor.findByPk(id);
      if (!produto) {
        throw new Error('Produto não encontrado.');
      }

      await produto.destroy();
      return { message: "Produto deletado com sucesso." };

    } catch (error: any) {
      console.error(`Erro ao deletar produto com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao deletar produto." };
    }
  }
}

export default new ProdutoFornecedorController();