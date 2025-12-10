import sequelize from '../../config/database';
import { PerfilPromotora } from '../../models';
import { PerfilPromotoraCreationInterface } from '../../interfaces/Promotora/PerfilPromotoraInterface';

class PerfilPromotoraController {

  /**
   * Cria um novo perfil de promotora.
   */
  async createPerfil(data: PerfilPromotoraCreationInterface) {
    const t = await sequelize.transaction();
    try {
      const novoPerfil = await PerfilPromotora.create(data, { transaction: t });
      await t.commit();
      return novoPerfil;
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar perfil de promotora:", error);
      // Tratamento para erro de duplicidade (Unique constraint)
      if (error.name === 'SequelizeUniqueConstraintError') {
        return { error: true, message: "Já existe um perfil com este nome." };
      }
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca todos os perfis cadastrados.
   */
  async findAllPerfis() {
    try {
      const perfis = await PerfilPromotora.findAll();
      return perfis;
    } catch (error: any) {
      console.error("Erro ao buscar perfis de promotora:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca um perfil por ID.
   */
  async findPerfilById(id: number) {
    try {
      const perfil = await PerfilPromotora.findByPk(id);
      if (!perfil) {
        return { error: true, message: "Perfil não encontrado.", status: 404 };
      }
      return perfil;
    } catch (error: any) {
      console.error(`Erro ao buscar perfil com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um perfil.
   */
  async updatePerfil(id: number, data: Partial<PerfilPromotoraCreationInterface>) {
    const t = await sequelize.transaction();
    try {
      const perfil = await PerfilPromotora.findByPk(id);
      if (!perfil) throw new Error('Perfil não encontrado.');

      await perfil.update(data, { transaction: t });
      await t.commit();

      return perfil;
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar perfil com ID ${id}:`, error);
      if (error.name === 'SequelizeUniqueConstraintError') {
        return { error: true, message: "Já existe outro perfil com este nome." };
      }
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta um perfil.
   */
  async deletePerfil(id: number) {
    const t = await sequelize.transaction();
    try {
      const perfil = await PerfilPromotora.findByPk(id);
      if (!perfil) throw new Error('Perfil não encontrado.');

      // Devido ao 'onDelete: CASCADE' configurado no Model PromotoraPerfil,
      // as associações com promotoras serão removidas automaticamente pelo banco.
      await perfil.destroy({ transaction: t });

      await t.commit();
      return { message: "Perfil deletado com sucesso." };
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar perfil com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new PerfilPromotoraController();