import sequelize from '../../config/database';
import InstanciaWhatsapp from '../../models/Whatsapp/InstanciaWhatsappModels';
import { Op } from 'sequelize';
import { InstanciaWhatsappCreationAttributes } from '../../interfaces/Whatsapp/InstanciaWhatsappInterface';

class InstanciaWhatsappController {

  async createInstancia(data: InstanciaWhatsappCreationAttributes) {
    // Verificação de duplicidade no nome_api
    const instanciaExistente = await InstanciaWhatsapp.findOne({ 
      where: { nome_api: data.nome_api } 
    });

    if (instanciaExistente) {
      return { 
        error: true, 
        message: "Já existe uma instância cadastrada com este Nome (slug)." 
      };
    }
    
    const t = await sequelize.transaction();

    try {
      const novaInstancia = await InstanciaWhatsapp.create(data, { transaction: t });
      await t.commit();
      return this.findInstanciaById(novaInstancia.id);

    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar instância:", error);
      return { error: true, message: error.message || "Erro desconhecido ao criar instância." };
    }
  }

  async findAllInstancias() {
    try {
      const instancias = await InstanciaWhatsapp.findAll({
        order: [['id', 'ASC']],
      });
      return instancias;
    } catch (error: any) {
      console.error("Erro ao buscar instâncias:", error);
      return { error: true, message: error.message || "Erro desconhecido ao buscar instâncias." };
    }
  }

  async findInstanciaById(id: number) {
    try {
      const instancia = await InstanciaWhatsapp.findByPk(id);
      return instancia;
    } catch (error: any) {
      console.error(`Erro ao buscar instância com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async updateInstancia(id: number, data: Partial<InstanciaWhatsappCreationAttributes>) {
    const t = await sequelize.transaction();

    try {
      const instancia = await InstanciaWhatsapp.findByPk(id);
      if (!instancia) {
        throw new Error('Instância não encontrada.');
      }

      // Verifica duplicidade se tentar mudar o nome_api
      if (data.nome_api && data.nome_api !== instancia.nome_api) {
        const duplicada = await InstanciaWhatsapp.findOne({
          where: { 
            nome_api: data.nome_api,
            id: { [Op.ne]: id }
          },
          transaction: t
        });

        if (duplicada) {
          throw new Error("Este Nome de API já está em uso por outra instância.");
        }
      }

      await instancia.update(data, { transaction: t });
      await t.commit();
      return this.findInstanciaById(id);

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar instância com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao atualizar instância." };
    }
  }

  async deleteInstancia(id: number) {
    const t = await sequelize.transaction();

    try {
      const instancia = await InstanciaWhatsapp.findByPk(id);
      if (!instancia) {
        throw new Error('Instância não encontrada.');
      }

      await instancia.destroy({ transaction: t });
      await t.commit();
      return { message: "Instância deletada com sucesso." };

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar instância com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao deletar instância." };
    }
  }
}

export default new InstanciaWhatsappController();