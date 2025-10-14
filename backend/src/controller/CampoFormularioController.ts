import { CampoFormulario, Formulario } from '../models';
import { CampoFormularioCreationInterface } from '../interfaces/CampoFormularioInterface';

class CampoFormularioController {

  /**
   * Cria um novo campo dentro de um formulário existente.
   */
  async createCampo(formulario_id: number, data: Omit<CampoFormularioCreationInterface, 'formulario_id'>) {
    try {
      const formulario = await Formulario.findByPk(formulario_id);
      if (!formulario) {
        throw new Error(`Formulário com ID ${formulario_id} não encontrado.`);
      }

      const novoCampo = await CampoFormulario.create({ ...data, formulario_id });
      return novoCampo;
    } catch (error: any) {
      console.error("Erro ao criar campo de formulário:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca todos os campos de um formulário específico.
   */
  async findCamposByFormulario(formulario_id: number) {
    try {
      const campos = await CampoFormulario.findAll({
        where: { formulario_id },
        order: [['id', 'ASC']],
      });
      return campos;
    } catch (error: any) {
      console.error(`Erro ao buscar campos do formulário ${formulario_id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um campo de formulário.
   */
  async updateCampo(id: number, data: Partial<CampoFormularioCreationInterface>) {
    try {
      const [updated] = await CampoFormulario.update(data, { where: { id } });
      if (updated) {
        return await CampoFormulario.findByPk(id);
      }
      throw new Error('Campo de formulário não encontrado.');
    } catch (error: any) {
      console.error(`Erro ao atualizar campo com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta um campo de formulário.
   */
  async deleteCampo(id: number) {
    try {
      const deleted = await CampoFormulario.destroy({ where: { id } });
      if (deleted) {
        return { message: "Campo de formulário deletado com sucesso." };
      }
      throw new Error('Campo de formulário não encontrado.');
    } catch (error: any) {
      console.error(`Erro ao deletar campo com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new CampoFormularioController();