import { Experiencia } from '../../models'; // Importa o model a partir do index.ts

// Neste arquivo não há associações diretas para Experiencia,
// então não precisamos defini-las aqui.

class ExperienciaController {
  /**
   * Cria uma nova experiência no banco de dados.
   * @param descricao A descrição da experiência.
   * @returns O objeto da experiência criada.
   */
  async createExperiencia(descricao: string) {
    try {
      if (!descricao) {
        throw new Error('A descrição é obrigatória.');
      }
      const novaExperiencia = await Experiencia.create({ descricao });
      return novaExperiencia;
    } catch (error: any) {
      console.error("Erro ao criar experiência:", error);
      // Retorna um objeto de erro para a camada de rota tratar
      return { error: true, message: error.message || "Erro desconhecido ao criar experiência." };
    }
  }

  /**
   * Busca todas as experiências cadastradas.
   * @returns Um array com todas as experiências.
   */
  async findAllExperiencias() {
    try {
      const experiencias = await Experiencia.findAll();
      return experiencias;
    } catch (error: any) {
      console.error("Erro ao buscar experiências:", error);
      return { error: true, message: error.message || "Erro desconhecido ao buscar experiências." };
    }
  }

  /**
   * Busca uma experiência específica pelo seu ID.
   * @param id O ID da experiência a ser buscada.
   * @returns O objeto da experiência encontrada ou null se não for encontrada.
   */
  async findExperienciaById(id: number) {
    try {
      const experiencia = await Experiencia.findByPk(id);
      return experiencia;
    } catch (error: any) {
      console.error(`Erro ao buscar experiência com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza uma experiência existente.
   * @param id O ID da experiência a ser atualizada.
   * @param descricao A nova descrição para a experiência.
   * @returns O objeto da experiência atualizada.
   */
  async updateExperiencia(id: number, descricao: string) {
    try {
      const [updated] = await Experiencia.update({ descricao }, { where: { id: id } });
      
      if (updated) {
        const updatedExperiencia = await Experiencia.findByPk(id);
        return updatedExperiencia;
      }
      
      // Se 'updated' for 0, significa que não encontrou o registro
      return { error: true, message: 'Experiência não encontrada para atualização.' };
    } catch (error: any) {
      console.error(`Erro ao atualizar experiência com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao atualizar." };
    }
  }

  /**
   * Deleta uma experiência pelo seu ID.
   * @param id O ID da experiência a ser deletada.
   * @returns Um objeto com uma mensagem de sucesso.
   */
  async deleteExperiencia(id: number) {
    try {
      const deleted = await Experiencia.destroy({ where: { id: id } });
      
      if (deleted) {
        return { message: "Experiência deletada com sucesso." };
      }
      
      return { error: true, message: 'Experiência não encontrada para deleção.' };
    } catch (error: any) {
      console.error(`Erro ao deletar experiência com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao deletar." };
    }
  }
}

export default new ExperienciaController();