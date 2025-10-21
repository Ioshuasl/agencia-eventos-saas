import sequelize from '../config/database';
import {
  Evento,
  Cliente,
  Promotora,
  Fornecedor,
  EventoPromotora,
  EventoFornecedor,
  RegistroPonto,
  ItemEvento,
  Usuario,
  EventoFoto,
} from '../models';
import { EventoCreationInterface } from '../interfaces/EventoInterface';
import { ItemEventoCreationInterface } from '../interfaces/ItemEventoInterface';
import { EventoStatusEnum } from '../interfaces/EventoStatusEnum';

// Tipos para os dados de entrada
type AssociacaoPromotora = {
  promotora_id: number;
  cache: number;
};

type AssociacaoFornecedor = {
  fornecedor_id: number;
  item_descricao: string;
  valor: number;
};

type EventoCompletoCreation = EventoCreationInterface & {
  itens?: Omit<ItemEventoCreationInterface, 'evento_id'>[];
  promotoras?: AssociacaoPromotora[];
  fornecedores?: AssociacaoFornecedor[];
};

class EventoController {

  /**
   * Cria um novo Evento (iniciando como 'orçamento') e seus itens associados.
   */
  async createEvento(data: EventoCompletoCreation) {
    const { itens, promotoras, fornecedores, ...dadosEvento } = data;

    // 1. Verifica se o cliente existe ANTES de iniciar a transação.
    try {
      const cliente = await Cliente.findByPk(dadosEvento.cliente_id);
      if (!cliente) {
        return {
          error: true,
          message: `Cliente com ID ${dadosEvento.cliente_id} não encontrado.`
        };
      }
    } catch (error: any) {
      return { error: true, message: "Erro ao verificar cliente: " + error.message };
    }

    try {
      const usuario = await Usuario.findByPk(dadosEvento.usuario_id); 
      if (!usuario) {
        return {
          error: true,
          // @ts-ignore
          message: `Usuário com ID ${dadosEvento.usuario_id} não encontrado.`
        };
      }
    } catch (error: any) {
      return { error: true, message: "Erro ao verificar usuário: " + error.message };
    }

    // Se o cliente foi encontrado, continua com a transação
    const t = await sequelize.transaction();
    try {
      // Garante que o status inicial seja 'orçamento' se não for especificado
      if (!dadosEvento.status) {
        dadosEvento.status = EventoStatusEnum.Orcamento;
      }

      // 2. Cria o cabeçalho do Evento (agora de forma segura)
      const novoEvento = await Evento.create(dadosEvento, { transaction: t });

      // 3. Cria os itens do evento/orçamento, se houver
      if (itens && itens.length > 0) {
        const itensParaCriar = itens.map(item => ({
          ...item,
          evento_id: novoEvento.id,
        }));
        await ItemEvento.bulkCreate(itensParaCriar, { transaction: t });
      }

      // Lógica original para associar promotoras e fornecedores na criação
      if (promotoras && promotoras.length > 0) {
        const promotorasParaCriar = promotoras.map(p => ({ ...p, evento_id: novoEvento.id }));
        await EventoPromotora.bulkCreate(promotorasParaCriar, { transaction: t });
      }

      if (fornecedores && fornecedores.length > 0) {
        const fornecedoresParaCriar = fornecedores.map(f => ({ ...f, evento_id: novoEvento.id }));
        await EventoFornecedor.bulkCreate(fornecedoresParaCriar, { transaction: t });
      }

      await t.commit();
      return this.findEventoById(novoEvento.id);
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar evento/orçamento:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca todos os eventos, com possibilidade de filtrar por status.
   */
  async findAllEventos(filtros: any = {}) {
    try {
      const where: any = {};
      if (filtros.status) {
        where.status = filtros.status;
      }

      const eventos = await Evento.findAll({
        where,
        include: [{ model: Cliente, as: 'cliente', attributes: ['id', 'nome_fantasia'] }],
        order: [['data_inicio', 'DESC']],
      });
      return eventos;
    } catch (error: any) {
      console.error("Erro ao buscar eventos:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca um evento por ID com todos os detalhes associados.
   */
  async findEventoById(id: number) {
    try {
      const evento = await Evento.findByPk(id, {
        include: [
          // Dados principais do evento
          { model: Cliente, as: 'cliente' },
          { model: Usuario, as: 'usuario', attributes: { exclude: ['senha'] } },
          { model: ItemEvento, as: 'itens' },
          { model: RegistroPonto, as: 'registros_ponto' },
          {
            model: EventoFoto,
            as: 'fotos',
            include: [{
              model: Promotora,
              as: 'promotora',
              attributes: ['id', 'nome']
            }]
          },
          {
            model: EventoPromotora,
            as: 'detalhesPromotoras',
            include: [{
              model: Promotora,
              as: 'promotora',
              attributes: { exclude: ['senha'] } 
            }]
          },
          {
            model: EventoFornecedor,
            as: 'detalhesFornecedores',
            include: [{
              model: Fornecedor,
              as: 'fornecedor'
            }]
          }
        ],
        order: [
          [{ model: ItemEvento, as: 'itens' }, 'id', 'ASC'],
          [{ model: EventoFoto, as: 'fotos' }, 'id', 'ASC']
        ]
      });
      return evento;
    } catch (error: any) {
      console.error(`Erro ao buscar evento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um evento e sincroniza seus itens.
   */
  async updateEvento(id: number, data: Partial<EventoCompletoCreation>) {
    const t = await sequelize.transaction();
    try {
      const evento = await Evento.findByPk(id);
      if (!evento) throw new Error('Evento não encontrado.');

      const { itens, ...dadosEvento } = data;

      // 1. Atualiza os dados do evento (ex: mudança de status de 'orçamento' para 'aprovado')
      await evento.update(dadosEvento, { transaction: t });

      // 2. Se um novo array de itens foi enviado, sincroniza-os
      if (itens) {
        // Deleta os itens antigos
        await ItemEvento.destroy({ where: { evento_id: id }, transaction: t });
        // Cria os novos itens
        if (itens.length > 0) {
          const itensParaCriar = itens.map(item => ({
            ...item,
            evento_id: id,
          }));
          await ItemEvento.bulkCreate(itensParaCriar, { transaction: t });
        }
      }

      await t.commit();
      return this.findEventoById(id);
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar evento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta um evento.
   */
  async deleteEvento(id: number) {
    try {
      const deleted = await Evento.destroy({ where: { id } });
      if (deleted) {
        return { message: "Evento deletado com sucesso." };
      }
      throw new Error('Evento não encontrado.');
    } catch (error: any) {
      console.error(`Erro ao deletar evento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
  
  // --- Métodos para gerenciar associações (permanecem os mesmos) ---
  
  async addPromotoraToEvento(evento_id: number, data: AssociacaoPromotora) {
      try {
          const associacao = await EventoPromotora.create({ evento_id, ...data });
          return associacao;
      } catch (error: any) {
          console.error("Erro ao adicionar promotora ao evento:", error);
          return { error: true, message: error.message || "Erro desconhecido." };
      }
  }

  async removePromotoraFromEvento(evento_id: number, promotora_id: number) {
      try {
          const deleted = await EventoPromotora.destroy({ where: { evento_id, promotora_id } });
          if(deleted) return { message: 'Promotora removida do evento com sucesso.' };
          throw new Error('Associação entre promotora e evento não encontrada.');
      } catch (error: any) {
          console.error("Erro ao remover promotora do evento:", error);
          return { error: true, message: error.message || "Erro desconhecido." };
      }
  }
}

export default new EventoController();