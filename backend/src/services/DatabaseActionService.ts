import { Op } from 'sequelize';
// Importação de todos os modelos necessários
import Evento from '../models/Evento/EventoModels';
import Promotora from '../models/Promotora/PromotoraModels';
import LancamentoFinanceiro from '../models/Financeiro/LancamentoFinanceiroModels';
import DiaTrabalhoPromotora from '../models/Evento/DiaTrabalhoPromotoraModels';
import Cliente from '../models/Cliente/ClienteModels';
import TipoEvento from '../models/Evento/TipoEventoModels';
import EventoPromotora from '../models/Evento/EventoPromotoraModels';

class DatabaseActionService {
  /**
   * Mapeamento de strings para modelos do Sequelize
   */
  private modelMap: any = {
    evento: Evento,
    promotora: Promotora,
    lancamento_financeiro: LancamentoFinanceiro,
    dia_trabalho: DiaTrabalhoPromotora,
  };

  /**
   * Método principal que interpreta o JSON da IA e executa a ação
   */
  public async execute(actionDetails: any) {
    const { type, table, criteria, update_data } = actionDetails;
    const Model = this.modelMap[table];

    if (!Model) {
      throw new Error(`Tabela '${table}' não mapeada no DatabaseActionService.`);
    }

    switch (type) {
      case 'SEARCH':
        return await this.handleSearch(Model, table, criteria);

      case 'CHANGE_STATUS':
      case 'UPDATE':
      case 'CONFIRM_PAYMENT':
        return await this.handleUpdate(Model, table, criteria, update_data);

      default:
        console.warn(`⚠️ Tipo de ação '${type}' não reconhecido.`);
        return null;
    }
  }

  /**
   * Lógica de busca inteligente (incluindo relacionamentos por nome)
   */
  private async handleSearch(Model: any, tableName: string, criteria: any) {
    const options: any = { where: {} };

    // Tratamento especial para buscas por Nome de Cliente ou Tipo de Evento
    if (tableName === 'evento') {
      options.include = [];
      
      if (criteria.cliente) {
        options.include.push({
          model: Cliente,
          as: 'cliente',
          where: { nome: { [Op.iLike]: `%${criteria.cliente}%` } }
        });
        delete criteria.cliente;
      }

      if (criteria.tipo_evento) {
        options.include.push({
          model: TipoEvento,
          as: 'tipo_evento',
          where: { nome: { [Op.iLike]: `%${criteria.tipo_evento}%` } }
        });
        delete criteria.tipo_evento;
      }
    }

    // Aplica os demais critérios simples no WHERE
    options.where = criteria;

    return await Model.findAll(options);
  }

  /**
   * Lógica de atualização de registros
   */
  private async handleUpdate(Model: any, tableName: string, criteria: any, updateData: any) {
    // Para updates, primeiro buscamos o(s) registro(s) para garantir que existam
    // e para poder retornar o que foi alterado
    const records = await this.handleSearch(Model, tableName, criteria);

    if (records.length === 0) {
      return { success: false, message: "Nenhum registro encontrado para atualizar." };
    }

    const ids = records.map((r: any) => r.id);

    const [affectedCount] = await Model.update(updateData, {
      where: { id: ids }
    });

    return {
      success: true,
      affectedCount,
      updatedIds: ids,
      data: updateData
    };
  }
}

export default new DatabaseActionService();