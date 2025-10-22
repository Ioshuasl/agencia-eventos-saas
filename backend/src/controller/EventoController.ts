import sequelize from '../config/database';
import {
  Evento,
  Cliente,
  Promotora,
  Fornecedor,
  EventoPromotora,
  DiaTrabalhoPromotora, // <-- ADICIONADO
  RespostaFormulario, // <-- ADICIONADO
  EventoFornecedor,
  RegistroPonto,
  ItemEvento,
  Usuario,
  EventoFoto,
  CampoFormulario, // <-- ADICIONADO (Para include opcional)
} from '../models';
import { EventoCreationInterface } from '../interfaces/EventoInterface';
import { ItemEventoCreationInterface } from '../interfaces/ItemEventoInterface';
import { EventoStatusEnum } from '../interfaces/EventoStatusEnum';
import { Transaction } from 'sequelize';

// ---- TIPOS DE ENTRADA REFATORADOS ----

// Define os dados para uma única diária
type DadosDiaria = {
  id?: number; // Opcional: usado para atualização
  data_trabalho: Date;
  cache_dia: number;
  horario_entrada?: Date | null;
  horario_saida?: Date | null;
  horas_trabalhadas?: number | null;
  descricao_gasto_extra?: string | null;
  valor_gasto_extra?: number;
  descricao_desconto?: string | null;
  valor_desconto?: number;
};

// A 'AssociacaoPromotora' agora contém as diárias
type AssociacaoPromotora = {
  promotora_id: number;
  diarias: DadosDiaria[]; // Em vez de 'cache', agora temos um array de diárias
};

// AssociacaoFornecedor (permanece igual)
type AssociacaoFornecedor = {
  fornecedor_id: number;
  item_descricao: string;
  valor: number;
};

// O tipo de criação/atualização do evento
type EventoCompletoCreation = EventoCreationInterface & {
  itens?: Omit<ItemEventoCreationInterface, 'evento_id'>[];
  promotoras?: AssociacaoPromotora[]; // <-- Tipo atualizado
  fornecedores?: AssociacaoFornecedor[];
};

class EventoController {

  /**
   * Cria um novo Evento (iniciando como 'orçamento'), seus itens e alocações de promotoras/diárias.
   */
  async createEvento(data: EventoCompletoCreation) {
    const { itens, promotoras, fornecedores, ...dadosEvento } = data;

    // 1. Verifica se o cliente e usuário existem ANTES de iniciar a transação.
    try {
      const cliente = await Cliente.findByPk(dadosEvento.cliente_id);
      if (!cliente) {
        return {
          error: true,
          message: `Cliente com ID ${dadosEvento.cliente_id} não encontrado.`
        };
      }
      const usuario = await Usuario.findByPk(dadosEvento.usuario_id);
      if (!usuario) {
        return {
          error: true,
          // @ts-ignore
          message: `Usuário com ID ${dadosEvento.usuario_id} não encontrado.`
        };
      }
    } catch (error: any) {
      return { error: true, message: "Erro ao verificar cliente/usuário: " + error.message };
    }

    const t = await sequelize.transaction();
    try {
      // 2. Garante o status inicial
      if (!dadosEvento.status) {
        dadosEvento.status = EventoStatusEnum.Orcamento;
      }

      // 3. Cria o cabeçalho do Evento
      const novoEvento = await Evento.create(dadosEvento, { transaction: t });

      // 4. Cria os itens do evento/orçamento, se houver
      if (itens && itens.length > 0) {
        const itensParaCriar = itens.map(item => ({
          ...item,
          evento_id: novoEvento.id,
        }));
        await ItemEvento.bulkCreate(itensParaCriar, { transaction: t });
      }

      // 5. Cria as alocações de Promotoras e suas respectivas diárias
      if (promotoras && promotoras.length > 0) {
        for (const p of promotoras) {
          // 5.1. Cria o vínculo principal (a alocação)
          const alocacao = await EventoPromotora.create({
            evento_id: novoEvento.id,
            promotora_id: p.promotora_id
          }, { transaction: t });

          // 5.2. Prepara e cria as diárias para esta alocação
          if (p.diarias && p.diarias.length > 0) {
            const diariasParaCriar = p.diarias.map(dia => ({
              ...dia, // Contém data_trabalho, cache_dia, etc.
              evento_promotora_id: alocacao.id,
            }));
            await DiaTrabalhoPromotora.bulkCreate(diariasParaCriar, { transaction: t });
          }
        }
      }

      // 6. Cria as associações de fornecedores, se houver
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
    } catch (error: any)
    {
      console.error("Erro ao buscar eventos:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async findAllOrcamentos() {
    try {
      const eventos = await Evento.findAll({
        where: {
          status: EventoStatusEnum.Orcamento
        },
        include: [{ 
          model: Cliente, 
          as: 'cliente', 
          attributes: ['id', 'nome_fantasia'] 
        }],
        order: [['data_inicio', 'DESC']],
      });
      return eventos;
    } catch (error: any) {
      console.error("Erro ao buscar orçamentos:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca um evento por ID com todos os detalhes aninhados (diárias, respostas, etc.).
   */
  async findEventoById(id: number) {
    try {
      const evento = await Evento.findByPk(id, {
        include: [
          // Dados principais do evento
          { model: Cliente, as: 'cliente' },
          { model: Usuario, as: 'usuario', attributes: { exclude: ['senha'] } },
          { model: ItemEvento, as: 'itens' },
          { model: RegistroPonto, as: 'registros_ponto' }, // Log de auditoria
          {
            model: EventoFoto,
            as: 'fotos',
            include: [{
              model: Promotora,
              as: 'promotora',
              attributes: ['id', 'nome']
            }]
          },
          // ---- INCLUDE REFATORADO PARA PROMOTORAS/DIÁRIAS ----
          {
            model: EventoPromotora,
            as: 'detalhesPromotoras', // (Evento -> EventoPromotora)
            include: [
              {
                // Inclui os dados da Promotora
                model: Promotora,
                as: 'promotora',
                attributes: { exclude: ['senha'] }
              },
              {
                // Inclui as DIÁRIAS desta alocação
                model: DiaTrabalhoPromotora,
                as: 'diarias', // (EventoPromotora -> DiaTrabalhoPromotora)
                include: [
                  {
                    // Inclui as RESPOSTAS DE FORMULÁRIO desta diária
                    model: RespostaFormulario,
                    as: 'respostas_formulario', // (DiaTrabalhoPromotora -> RespostaFormulario)
                    include: [
                      { // Opcional: incluir a "pergunta"
                        model: CampoFormulario, 
                        as: 'campo', 
                        attributes: ['id', 'label', 'tipo_campo'] 
                      }
                    ]
                  }
                ]
              }
            ]
          },
          // ----------------------------------------------------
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
          [{ model: EventoFoto, as: 'fotos' }, 'id', 'ASC'],
          // Opcional: ordenar as diárias por data
          // [sequelize.literal('`detalhesPromotoras->diarias`.`data_trabalho`'), 'ASC']
        ]
      });
      return evento;
    } catch (error: any) {
      console.error(`Erro ao buscar evento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza um evento e sincroniza todos os seus filhos (itens, promotoras, diárias).
   */
  async updateEvento(id: number, data: Partial<EventoCompletoCreation>) {
    const t = await sequelize.transaction();
    try {
      const evento = await Evento.findByPk(id);
      if (!evento) throw new Error('Evento não encontrado.');

      const { itens, promotoras, fornecedores, ...dadosEvento } = data;

      // 1. Atualiza os dados do evento (ex: status, datas, etc.)
      await evento.update(dadosEvento, { transaction: t });

      // 2. Sincroniza Itens do Evento (se enviado)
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

      // 3. Sincroniza Promotoras e suas Diárias (se enviado)
      if (promotoras) {
        await this.sincronizarPromotoras(id, promotoras, t);
      }
      
      // 4. Sincroniza Fornecedores (lógica similar pode ser adicionada aqui se necessário)
      // (Por enquanto, o 'update' não mexe em fornecedores, apenas o 'create')

      await t.commit();
      return this.findEventoById(id);
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar evento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Método auxiliar para sincronizar promotoras e diárias dentro de uma transação.
   * Lógica de Sincronização (Diff):
   * 1. Deleta alocações (e seus filhos) que não estão na nova lista.
   * 2. Cria novas alocações (e seus filhos) que estão na nova lista.
   * 3. Atualiza alocações existentes (sincronizando suas diárias).
   */
  private async sincronizarPromotoras(evento_id: number, novasPromotoras: AssociacaoPromotora[], t: Transaction) {
    // 1. Obter IDs atuais e novos
    const alocacoesAtuais = await EventoPromotora.findAll({
      where: { evento_id },
      include: [{ model: DiaTrabalhoPromotora, as: 'diarias' }],
      transaction: t
    }) as (EventoPromotora & { diarias: DiaTrabalhoPromotora[] })[];

    const promotorasAtuaisIds = alocacoesAtuais.map(a => a.promotora_id);
    const promotorasNovasIds = novasPromotoras.map(p => p.promotora_id);

    // 2. DELETAR: Alocações que não estão mais na lista
    const alocacoesParaDeletar = alocacoesAtuais.filter(a => !promotorasNovasIds.includes(a.promotora_id));
    for (const alocacao of alocacoesParaDeletar) {
      // Deleta em cascata (manualmente para segurança na transação): Respostas -> Diárias -> Alocação
      const diariaIds = alocacao.diarias.map(d => d.id);
      if (diariaIds.length > 0) {
        await RespostaFormulario.destroy({ 
          where: { dia_trabalho_id: diariaIds }, 
          transaction: t 
        });
      }
      await DiaTrabalhoPromotora.destroy({ 
        where: { evento_promotora_id: alocacao.id }, 
        transaction: t 
      });
      await alocacao.destroy({ transaction: t });
    }

    // 3. CRIAR: Novas alocações
    const promotorasParaCriar = novasPromotoras.filter(p => !promotorasAtuaisIds.includes(p.promotora_id));
    for (const p of promotorasParaCriar) {
      const novaAlocacao = await EventoPromotora.create({
        evento_id: evento_id,
        promotora_id: p.promotora_id
      }, { transaction: t });

      if (p.diarias && p.diarias.length > 0) {
        const diariasParaCriar = p.diarias.map(dia => ({ ...dia, id: undefined, evento_promotora_id: novaAlocacao.id }));
        await DiaTrabalhoPromotora.bulkCreate(diariasParaCriar, { transaction: t });
      }
    }

    const promotorasParaAtualizar = novasPromotoras.filter(p => promotorasAtuaisIds.includes(p.promotora_id));
    for (const p of promotorasParaAtualizar) {
      const alocacaoExistente = alocacoesAtuais.find(a => a.promotora_id === p.promotora_id)!;
      
      // Lógica de Sincronização de Diárias (usando data_trabalho como chave)
      const diariasAtuaisMap = new Map(alocacaoExistente.diarias.map(d => [d.data_trabalho.toISOString().split('T')[0], d]));
      const diariasNovasMap = new Map(p.diarias.map(d => [new Date(d.data_trabalho).toISOString().split('T')[0], d]));

      // 4a. Deletar Diárias que não existem mais
      for (const [dataStr, diariaAtual] of diariasAtuaisMap.entries()) {
        if (!diariasNovasMap.has(dataStr)) {
          await RespostaFormulario.destroy({ 
            where: { dia_trabalho_id: diariaAtual.id }, 
            transaction: t 
          });
          await diariaAtual.destroy({ transaction: t });
        }
      }
      
      // 4b. Criar / Atualizar Diárias
      for (const [dataStr, diariaNova] of diariasNovasMap.entries()) {
        const diariaExistente = diariasAtuaisMap.get(dataStr);
        if (!diariaExistente) {
          // Criar nova diária
          await DiaTrabalhoPromotora.create({
            ...diariaNova,
            id: undefined, // Garante que é um novo registro
            evento_promotora_id: alocacaoExistente.id
          }, { transaction: t });
        } else {
          // Atualizar diária existente
          await diariaExistente.update({
            cache_dia: diariaNova.cache_dia,
            horario_entrada: diariaNova.horario_entrada || null,
            horario_saida: diariaNova.horario_saida || null,
            horas_trabalhadas: diariaNova.horas_trabalhadas || null,
            descricao_gasto_extra: diariaNova.descricao_gasto_extra || null,
            valor_gasto_extra: diariaNova.valor_gasto_extra || 0,
            descricao_desconto: diariaNova.descricao_desconto || null,
            valor_desconto: diariaNova.valor_desconto || 0,
          }, { transaction: t });
        }
      }
    }
  }


  /**
   * Deleta um evento.
   */
  async deleteEvento(id: number) {
    // NOTA: Isso depende de ON DELETE CASCADE no banco de dados.
    // Se não estiver configurado, você precisará de uma transação 
    // para deletar manualmente todos os filhos (itens, alocações, diárias, etc.)
    // similar à lógica em 'sincronizarPromotoras'.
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

}

export default new EventoController();