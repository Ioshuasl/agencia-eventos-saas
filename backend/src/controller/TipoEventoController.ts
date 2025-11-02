import { TipoEvento } from '../models'; // Certifique-se de exportar TipoEvento de models/index.ts
import { TipoEventoCreationInterface } from '../interfaces/TipoEventoInterface';

class TipoEventoController {

  /**
   * Cria um novo Tipo de Evento.
   */
  async create(data: TipoEventoCreationInterface) {
    try {
      const novoTipoEvento = await TipoEvento.create(data);
      return novoTipoEvento;
    } catch (error: any) {
      // Trata erro de unicidade (nome duplicado)
      if (error.name === 'SequelizeUniqueConstraintError') {
        return { error: true, message: `Já existe um tipo de evento com o nome '${data.nome}'.` };
      }
      console.error("Erro ao criar Tipo de Evento:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca todos os Tipos de Evento.
   * (Por padrão, apenas os ativos)
   */
  async findAll(incluirInativos: boolean = false) {
    try {
      const where = incluirInativos ? {} : { ativo: true };
      const tiposEvento = await TipoEvento.findAll({
        where,
        order: [['nome', 'ASC']],
      });
      return tiposEvento;
    } catch (error: any) {
      console.error("Erro ao buscar Tipos de Evento:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca um Tipo de Evento por ID.
   */
  async findById(id: number) {
    try {
      const tipoEvento = await TipoEvento.findByPk(id);
      if (!tipoEvento) {
        throw new Error('Tipo de Evento não encontrado.');
      }
      return tipoEvento;
    } catch (error: any) {
      console.error(`Erro ao buscar Tipo de Evento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um Tipo de Evento.
   */
  async update(id: number, data: Partial<Omit<TipoEventoCreationInterface, 'id'>>) {
    try {
      const [updated] = await TipoEvento.update(data, { where: { id } });
      if (updated) {
        return await TipoEvento.findByPk(id);
      }
      throw new Error('Tipo de Evento não encontrado.');
    } catch (error: any) {
      // Trata erro de unicidade (nome duplicado)
      if (error.name === 'SequelizeUniqueConstraintError') {
        return { error: true, message: `Já existe um tipo de evento com o nome '${data.nome}'.` };
      }
      console.error(`Erro ao atualizar Tipo de Evento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta (ou desativa) um Tipo de Evento.
   * (Vamos implementar a desativação lógica como padrão, é mais seguro)
   */
  async softDelete(id: number) {
    try {
      // Nota: Estamos usando 'ativo: false' em vez de destroy()
      const [updated] = await TipoEvento.update({ ativo: false }, { where: { id } });
      if (updated) {
        return { message: "Tipo de Evento desativado com sucesso." };
      }
      throw new Error('Tipo de Evento não encontrado.');
    } catch (error: any) {
      console.error(`Erro ao desativar Tipo de Evento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new TipoEventoController();