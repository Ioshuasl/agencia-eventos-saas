import { CategoriaFornecedor } from '../../models';
import { CategoriaFornecedorCreationInterface } from '../../interfaces/Fornecedor/CategoriaFornecedorInterface';

class CategoriaFornecedorController {

  /**
   * Cria uma nova categoria de fornecedor.
   */
  async createCategoria(data: CategoriaFornecedorCreationInterface) {
    try {
      // A constraint 'unique' no modelo tratará nomes duplicados
      const novaCategoria = await CategoriaFornecedor.create(data);
      return novaCategoria;
    } catch (error: any) {
      if (error.name === 'SequelizeUniqueConstraintError') {
        return { error: true, message: "Já existe uma categoria com este nome." };
      }
      console.error("Erro ao criar categoria:", error);
      return { error: true, message: error.message || "Erro desconhecido ao criar categoria." };
    }
  }

  /**
   * Busca todas as categorias de fornecedores.
   */
  async findAllCategorias() {
    try {
      const categorias = await CategoriaFornecedor.findAll({
        order: [['nome', 'ASC']],
      });
      return categorias;
    } catch (error: any) {
      console.error("Erro ao buscar categorias:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca uma categoria específica pelo ID.
   */
  async findCategoriaById(id: number) {
    try {
      const categoria = await CategoriaFornecedor.findByPk(id);
      return categoria;
    } catch (error: any) {
      console.error(`Erro ao buscar categoria com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza o nome de uma categoria.
   */
  async updateCategoria(id: number, data: Partial<CategoriaFornecedorCreationInterface>) {
    try {
      const [updatedRows] = await CategoriaFornecedor.update(data, { where: { id } });
      if (updatedRows === 0) {
        throw new Error('Categoria não encontrada.');
      }
      return this.findCategoriaById(id);
    } catch (error: any) {
      if (error.name === 'SequelizeUniqueConstraintError') {
        return { error: true, message: "Já existe uma categoria com este nome." };
      }
      console.error(`Erro ao atualizar categoria ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao atualizar categoria." };
    }
  }

  /**
   * Deleta uma categoria.
   * Falhará se a categoria estiver em uso (onDelete: 'RESTRICT').
   */
  async deleteCategoria(id: number) {
    try {
      const categoria = await CategoriaFornecedor.findByPk(id);
      if (!categoria) {
        throw new Error('Categoria não encontrada.');
      }

      await categoria.destroy();
      return { message: "Categoria deletada com sucesso." };
    } catch (error: any) {
      // Captura o erro de chave estrangeira
      if (error.name === 'SequelizeForeignKeyConstraintError') {
        return { 
          error: true, 
          message: "Erro: Esta categoria está em uso por um ou mais fornecedores e não pode ser deletada." 
        };
      }
      console.error(`Erro ao deletar categoria ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao deletar categoria." };
    }
  }
}

export default new CategoriaFornecedorController();