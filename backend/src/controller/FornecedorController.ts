import sequelize from '../config/database';
import { Fornecedor, Endereco, Avaliacao } from '../models';
import { FornecedorCreationInterface } from '../interfaces/FornecedorInterface';
import { EnderecoCreationInterface } from '../interfaces/EnderecoInterface';

// Tipo para os dados de entrada da criação completa
type FornecedorCompletoCreation = FornecedorCreationInterface & {
  endereco: EnderecoCreationInterface;
};

class FornecedorController {

  /**
   * Cria um novo fornecedor e seu endereço.
   */
  async createFornecedor(data: FornecedorCompletoCreation) {
    const t = await sequelize.transaction();
    try {
      const { endereco, ...dadosFornecedor } = data;

      const novoEndereco = await Endereco.create(endereco, { transaction: t });
      const novoFornecedor = await Fornecedor.create({
        ...dadosFornecedor,
        endereco_id: novoEndereco.id,
      }, { transaction: t });

      await t.commit();
      return this.findFornecedorById(novoFornecedor.id);
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar fornecedor:", error);
      return { error: true, message: error.message || "Erro desconhecido ao criar fornecedor." };
    }
  }

  /**
   * Busca todos os fornecedores.
   */
  async findAllFornecedores() {
    try {
      const fornecedores = await Fornecedor.findAll({
        include: [{ model: Endereco, as: 'endereco' }],
        order: [['nome', 'ASC']],
      });
      return fornecedores;
    } catch (error: any) {
      console.error("Erro ao buscar fornecedores:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca um fornecedor por ID.
   */
  async findFornecedorById(id: number) {
    try {
      const fornecedor = await Fornecedor.findByPk(id, {
        include: [
          { model: Endereco, as: 'endereco' },
          { model: Avaliacao, as: 'avaliacoes' },
        ],
      });
      return fornecedor;
    } catch (error: any) {
      console.error(`Erro ao buscar fornecedor com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um fornecedor e/ou seu endereço.
   */
  async updateFornecedor(id: number, data: Partial<FornecedorCompletoCreation>) {
    const t = await sequelize.transaction();
    try {
      const fornecedor = await Fornecedor.findByPk(id);
      if (!fornecedor) throw new Error('Fornecedor não encontrado.');

      const { endereco, ...dadosFornecedor } = data;

      if (endereco) {
        await Endereco.update(endereco, { where: { id: fornecedor.endereco_id }, transaction: t });
      }

      await Fornecedor.update(dadosFornecedor, { where: { id }, transaction: t });

      await t.commit();
      return this.findFornecedorById(id);
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar fornecedor com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta um fornecedor e seu endereço.
   */
  async deleteFornecedor(id: number) {
    const t = await sequelize.transaction();
    try {
      const fornecedor = await Fornecedor.findByPk(id);
      if (!fornecedor) throw new Error('Fornecedor não encontrado.');
      
      const enderecoId = fornecedor.endereco_id;

      await fornecedor.destroy({ transaction: t });
      await Endereco.destroy({ where: { id: enderecoId }, transaction: t });

      await t.commit();
      return { message: "Fornecedor e endereço associado deletados com sucesso." };
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar fornecedor com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new FornecedorController();