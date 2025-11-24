import sequelize from '../../config/database';
import { Cliente, Endereco, Avaliacao, Evento, TipoEvento } from '../../models';
import { ClienteCreationInterface } from '../../interfaces/Cliente/ClienteInterface';
import { EnderecoCreationInterface } from '../../interfaces/Endereco/EnderecoInterface';

// Definição de um tipo para os dados de entrada da criação
type ClienteCompletoCreation = ClienteCreationInterface & {
  endereco: EnderecoCreationInterface;
};

class ClienteController {

  /**
   * Cria um novo cliente e seu endereço de forma transacional.
   * @param data Objeto contendo os dados do cliente e um objeto aninhado 'endereco'.
   * @returns O cliente recém-criado com seu endereço.
   */
  async createCliente(data: ClienteCompletoCreation) {

    const clienteExistente = await Cliente.findOne({ 
      where: { cnpj: data.cnpj } 
    });

    if (clienteExistente) {
      return { 
        error: true, 
        message: "Já existe um cliente cadastrado com este CNPJ." 
      };
    }
    
    const t = await sequelize.transaction(); // Inicia uma transação

    try {
      const { endereco, ...dadosCliente } = data;

      // 1. Cria o endereço dentro da transação
      const novoEndereco = await Endereco.create(endereco, { transaction: t });

      // 2. Cria o cliente, associando o ID do endereço recém-criado
      const novoCliente = await Cliente.create({
        ...dadosCliente,
        endereco_id: novoEndereco.id,
      }, { transaction: t });

      // 3. Se tudo deu certo, commita a transação
      await t.commit();

      // 4. Retorna o cliente completo com seu endereço
      return this.findClienteById(novoCliente.id);

    } catch (error: any) {
      // 5. Se algo deu errado, desfaz tudo (rollback)
      await t.rollback();
      console.error("Erro ao criar cliente:", error);
      return { error: true, message: error.message || "Erro desconhecido ao criar cliente." };
    }
  }

  /**
   * Busca todos os clientes, incluindo seus endereços.
   * @returns Um array de clientes.
   */
  async findAllClientes() {
    try {
      const clientes = await Cliente.findAll({
        include: [
          { model: Endereco, as: 'endereco' },
          { model: Avaliacao, as: 'avaliacoes' },
        ],
        
        order: [['nome_fantasia', 'ASC']],
      });
      return clientes;
    } catch (error: any) {
      console.error("Erro ao buscar clientes:", error);
      return { error: true, message: error.message || "Erro desconhecido ao buscar clientes." };
    }
  }

  /**
   * Busca apenas o ID e o Nome Fantasia de todos os clientes (para listas/selects).
   * @returns Um array de clientes com { id, nome_fantasia }.
   */
  async findAllClientesList() {
    try {
      const clientes = await Cliente.findAll({
        attributes: ['id', 'nome_fantasia'], //
        order: [['nome_fantasia', 'ASC']],
      });
      return clientes;
    } catch (error: any) {
      console.error("Erro ao buscar lista de clientes:", error);
      return { error: true, message: error.message || "Erro desconhecido ao buscar lista de clientes." };
    }
  }

  /**
   * Busca um cliente específico pelo ID, incluindo endereço e avaliações.
   * @param id O ID do cliente.
   * @returns O objeto do cliente ou null se não for encontrado.
   */
  async findClienteById(id: number) {
    try {
      const cliente = await Cliente.findByPk(id, {
        include: [
          { model: Endereco, as: 'endereco' },
          { model: Avaliacao, as: 'avaliacoes' },
          {
              model: Evento, // Inclui a associação 'eventos'
              as: 'eventos',
              attributes: ['id','codigo', 'valor'], // Seleciona apenas 'codigo' e 'valor' do Evento
              include: [
                {
                  model: TipoEvento, // Inclui o TipoEvento dentro do Evento
                  as: 'tipo_evento', // Nome do alias definido em index.ts
                  attributes: ['nome'], // Seleciona apenas o nome do TipoEvento
                }
              ]
            }
        ],
      });
      return cliente;
    } catch (error: any) {
      console.error(`Erro ao buscar cliente com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um cliente e/ou seu endereço de forma transacional.
   * @param id O ID do cliente.
   * @param data Objeto com os dados a serem atualizados. Pode conter um objeto 'endereco'.
   * @returns O cliente atualizado.
   */
  async updateCliente(id: number, data: Partial<ClienteCompletoCreation>) {
    const t = await sequelize.transaction();

    try {
      const cliente = await Cliente.findByPk(id);
      if (!cliente) {
        throw new Error('Cliente não encontrado.');
      }

      const { endereco, ...dadosCliente } = data;

      // 1. Se dados de endereço foram passados, atualiza o endereço
      if (endereco) {
        await Endereco.update(endereco, { where: { id: cliente.endereco_id }, transaction: t });
      }

      // 2. Atualiza os dados do cliente
      await Cliente.update(dadosCliente, { where: { id }, transaction: t });

      await t.commit();
      return this.findClienteById(id);

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar cliente com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao atualizar cliente." };
    }
  }

  /**
   * Deleta um cliente e seu endereço associado de forma transacional.
   * @param id O ID do cliente a ser deletado.
   * @returns Uma mensagem de sucesso.
   */
  async deleteCliente(id: number) {
    const t = await sequelize.transaction();

    try {
      const cliente = await Cliente.findByPk(id);
      if (!cliente) {
        throw new Error('Cliente não encontrado.');
      }
      const enderecoId = cliente.endereco_id;

      // 1. Deleta o cliente
      await cliente.destroy({ transaction: t });

      // 2. Deleta o endereço que estava associado a ele
      await Endereco.destroy({ where: { id: enderecoId }, transaction: t });

      await t.commit();
      return { message: "Cliente e endereço associado deletados com sucesso." };

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar cliente com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao deletar cliente." };
    }
  }
}

export default new ClienteController();