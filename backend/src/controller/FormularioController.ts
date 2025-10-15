import sequelize from '../config/database';
import { Formulario, CampoFormulario, Evento, RespostaFormulario, Promotora } from '../models';
import { FormularioCreationInterface } from '../interfaces/FormularioInterface';
import { CampoFormularioCreationInterface } from '../interfaces/CampoFormularioInterface';

// Novo tipo para os dados de entrada, que agora inclui o array de campos
type FormularioCompletoCreation = FormularioCreationInterface & {
  campos?: Omit<CampoFormularioCreationInterface, 'formulario_id'>[];
};

class FormularioController {

  /**
   * Cria um novo formulário e seus campos associados de forma transacional.
   */
  async createFormulario(data: FormularioCompletoCreation) {
    const t = await sequelize.transaction(); // Inicia uma transação
    try {
      const { campos, ...dadosFormulario } = data;

      // Valida se o evento associado existe
      const evento = await Evento.findByPk(dadosFormulario.evento_id);
      if (!evento) {
        throw new Error(`Evento com ID ${dadosFormulario.evento_id} não encontrado.`);
      }

      // 1. Cria o cabeçalho do formulário
      const novoFormulario = await Formulario.create(dadosFormulario, { transaction: t });

      // 2. Se houver campos, prepara-os e os insere no banco
      if (campos && campos.length > 0) {
        const camposParaCriar = campos.map(campo => ({
          ...campo,
          formulario_id: novoFormulario.id, // Associa o ID do formulário recém-criado
        }));
        await CampoFormulario.bulkCreate(camposParaCriar, { transaction: t });
      }

      // 3. Se tudo deu certo, commita a transação
      await t.commit();

      // 4. Retorna o formulário recém-criado com seus campos
      return this.findFormularioById(novoFormulario.id);

    } catch (error: any) {
      // 5. Se algo deu errado, desfaz tudo (rollback)
      await t.rollback();
      console.error("Erro ao criar formulário:", error);
      return { error: true, message: error.message || "Erro desconhecido ao criar formulário." };
    }
  }

  /**
   * Busca todos os formulários.
   */
  async findAllFormularios() {
    try {
      const formularios = await Formulario.findAll({
        order: [['titulo', 'ASC']],
      });
      return formularios;
    } catch (error: any) {
      console.error("Erro ao buscar formulários:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca um formulário por ID, incluindo seus campos.
   */
  async findFormularioById(id: number) {
    try {
      const formulario = await Formulario.findByPk(id, {
        include: [
          {
            model: CampoFormulario,
            as: 'campos',
            // --- AJUSTE AQUI ---
            // Aninhamos um 'include' para buscar as respostas de cada campo.
            include: [{
              model: RespostaFormulario,
              as: 'respostas',
              // Opcional, mas útil: incluir quem deu a resposta.
              include: [{
                model: Promotora,
                as: 'promotora',
                attributes: ['id', 'nome'] // Trazemos apenas o ID e o nome da promotora
              }]
            }]
          }
        ],
        // Ordena os campos e as respostas para uma exibição consistente
        order: [
          [{ model: CampoFormulario, as: 'campos' }, 'id', 'ASC'],
          [{ model: CampoFormulario, as: 'campos' }, { model: RespostaFormulario, as: 'respostas' }, 'id', 'ASC']
        ]
      });
      return formulario;
    } catch (error: any) {
      console.error(`Erro ao buscar formulário com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um formulário.
   */
  async updateFormulario(id: number, data: Partial<FormularioCreationInterface>) {
    try {
      const [updated] = await Formulario.update(data, { where: { id } });
      if (updated) {
        return this.findFormularioById(id);
      }
      throw new Error('Formulário não encontrado.');
    } catch (error: any) {
      console.error(`Erro ao atualizar formulário com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta um formulário (seus campos e respostas serão deletados em cascata).
   */
  async deleteFormulario(id: number) {
    try {
      const deleted = await Formulario.destroy({ where: { id } });
      if (deleted) {
        return { message: "Formulário deletado com sucesso." };
      }
      throw new Error('Formulário não encontrado.');
    } catch (error: any) {
      console.error(`Erro ao deletar formulário com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new FormularioController();