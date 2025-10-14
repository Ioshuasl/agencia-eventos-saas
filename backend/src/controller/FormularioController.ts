import { Formulario, CampoFormulario, Evento } from '../models';
import { FormularioCreationInterface } from '../interfaces/FormularioInterface';

class FormularioController {

  /**
   * Cria um novo formulário associado a um evento.
   */
  async createFormulario(data: FormularioCreationInterface) {
    try {
      // Valida se o evento associado existe
      const evento = await Evento.findByPk(data.evento_id);
      if (!evento) {
        throw new Error(`Evento com ID ${data.evento_id} não encontrado.`);
      }

      const novoFormulario = await Formulario.create(data);
      return novoFormulario;
    } catch (error: any) {
      console.error("Erro ao criar formulário:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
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
        include: [{ model: CampoFormulario, as: 'campos' }],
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