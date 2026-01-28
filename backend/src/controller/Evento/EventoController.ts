import sequelize from '../../config/database';
import { Transaction } from 'sequelize';
import {
  Evento,
  Cliente,
  Promotora,
  Fornecedor,
  EventoPromotora,
  DiaTrabalhoPromotora,
  RespostaFormulario,
  EventoFornecedor,
  RegistroPonto,
  ItemEvento,
  Usuario,
  EventoFoto,
  Formulario,
  CampoFormulario,
  AjusteDiaria,
  LancamentoFinanceiro,
  TipoEvento,
  ItemEntregaFornecedor,
  Sequencia,
  CategoriaFinanceira,
  Uniforme
} from '../../models';
import { EventoCreationInterface } from '../../interfaces/Evento/EventoInterface';
import { ItemEventoCreationInterface } from '../../interfaces/Evento/ItemEventoInterface';
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';
import { Op } from 'sequelize';
import { LancamentoTipoEnum } from '../../enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../../enum/CategoriaEntidadeEnum';
import { PromotoraStatusAlocacaoEnum } from '../../enum/PromotoraStatusAlocacaoEnum';
import notificationService from '../../services/NotificationService';
import { LancamentoStatusEnum } from '../../enum/LancamentoStatusEnum';
import PdfService from '../../services/PdfService';

type PaginationInfo = {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

// --- ATUALIZAÇÃO DA TIPAGEM DA DIÁRIA ---
type DadosDiaria = {
  id?: number;
  data_trabalho: Date;
  cache_dia: number;

  // Novos campos de Planejamento (Obrigatórios ou opcionais conforme regra)
  horario_inicio_previsto: string; // "HH:mm:ss"
  horario_fim_previsto: string;    // "HH:mm:ss"
  permite_intervalo: boolean;
  tempo_intervalo_minutos?: number | null;

  // Campos de Execução (Geralmente vêm nulos na criação/edição do evento)
  horario_entrada?: Date | null;
  horario_saida?: Date | null;
  horas_trabalhadas?: number | null;
};

type DadosItemEntrega = {
  id?: number;
  nome_produto: string;
  data_hora_entrega: Date;
  entregue?: boolean;
};

type AssociacaoPromotora = {
  promotora_id: number;
  data_pagamento?: Date | null;
  uniforme_id?: number | null; // <--- ADICIONADO
  diarias: DadosDiaria[];
};

type AssociacaoFornecedor = {
  fornecedor_id: number;
  valor: number;
  data_previsao_pagamento?: Date | null;
  itens_entrega?: DadosItemEntrega[];
};

interface AlocacaoComDetalhes extends EventoPromotora {
  diarias: (DiaTrabalhoPromotora & {
    ajustes: AjusteDiaria[];
  })[];
}

// Interface que estende Evento e inclui as associações carregadas no include
interface EventoComDetalhes extends Evento {
  detalhesPromotoras: AlocacaoComDetalhes[];
  detalhesFornecedores: EventoFornecedor[];
}

// --- Tipo de Criação ---
type EventoCompletoCreation = EventoCreationInterface & {
  itens?: Omit<ItemEventoCreationInterface, 'evento_id'>[];
  promotoras?: AssociacaoPromotora[];
  fornecedores?: AssociacaoFornecedor[];
};

/**
 * Normaliza uma entrada de data (Date ou string ISO) para uma
 * chave de string YYYY-MM-DD, sem usar o new Date() em strings.
 */
const normalizeDateKey = (dateInput: Date | string): string => {
  if (typeof dateInput === 'string') {
    return dateInput.substring(0, 10);
  }
  // Se for um objeto Date (do Sequelize), converte para ISO e pega os 10 primeiros
  return dateInput.toISOString().substring(0, 10);
};

const normalizeTime = (time: string | null | undefined) => {
  if (!time) return null;
  return time.substring(0, 5);
};

// Agora aceita 'undefined' explicitamente na assinatura
const isSameDay = (d1: Date | string | null | undefined, d2: Date | string | null | undefined): boolean => {
  // Se ambos forem falsy (null ou undefined), consideramos que são iguais (não definidos)
  if (!d1 && !d2) return true;

  // Se apenas um for falsy, houve mudança
  if (!d1 || !d2) return false;

  // Comparação segura convertendo para string YYYY-MM-DD
  const date1 = typeof d1 === 'string' ? d1.substring(0, 10) : d1.toISOString().substring(0, 10);
  const date2 = typeof d2 === 'string' ? d2.substring(0, 10) : d2.toISOString().substring(0, 10);

  return date1 === date2;
};

const forceUTC = (val: any): any => {
  // Se não existir valor, retorna null/undefined
  if (!val) return val;

  // Se for string, não estiver vazia e parecer uma data ISO sem fuso (sem Z, + ou - no fim)
  if (typeof val === 'string' && val.length > 10) {
    if (!val.endsWith('Z') && !val.includes('+') && !val.match(/-\d{2}:\d{2}$/)) {
      return `${val}Z`; // Retorna string com Z. O Sequelize converte para Date depois.
    }
  }
  return val;
};

// --- FUNÇÃO DE CÁLCULO DE PAGAMENTO DA PROMOTORA ---
const calcularPagamentoPromotoraController = (alocacao: AlocacaoComDetalhes): number => {
  let total = 0;

  (alocacao.diarias || []).forEach(diaria => {
    total += parseFloat(diaria.cache_dia as any || '0');

    (diaria.ajustes || []).forEach((ajuste: AjusteDiaria) => {
      const valorAjuste = parseFloat(ajuste.valor as any || '0');

      if (ajuste.tipo === 'gasto_extra') {
        total += valorAjuste;
      } else if (ajuste.tipo === 'desconto') {
        total -= valorAjuste;
      }
    });
  });

  return Math.round(total * 100) / 100;
};

class EventoController {

  /**
   * Cria um novo Evento completo.
   */
  async createEvento(data: EventoCompletoCreation) {
    const { itens, promotoras, fornecedores, ...dadosEvento } = data;

    // 1. Inicia a transação
    const t = await sequelize.transaction();

    try {

      // --- 2. GERAÇÃO DO CÓDIGO AUTO-INCREMENTAL ---
      const nomeSequencia = 'evento';
      let novoCodigo: string;

      const sequencia = await Sequencia.findOne({
        where: { nome: nomeSequencia },
        transaction: t,
        lock: t.LOCK.UPDATE
      });

      if (!sequencia) {
        await t.rollback();
        return { error: true, message: `Configuração de sequência '${nomeSequencia}' não encontrada.` };
      }

      const valorAtual = sequencia.proximo_valor;
      novoCodigo = `OP${String(valorAtual).padStart(5, '0')}`;

      await sequencia.update({ proximo_valor: valorAtual + 1 }, { transaction: t });
      // --- FIM DA GERAÇÃO DO CÓDIGO ---


      // --- 3. VERIFICAÇÕES DE CHAVES ESTRANGEIRAS ---
      try {
        const cliente = await Cliente.findByPk(dadosEvento.cliente_id);
        if (!cliente) {
          await t.rollback();
          return { error: true, message: `Cliente com ID ${dadosEvento.cliente_id} não encontrado.` };
        }

        // Verifica Usuario APENAS se foi informado
        if (dadosEvento.usuario_id) {
          const usuario = await Usuario.findByPk(dadosEvento.usuario_id);
          if (!usuario) {
            await t.rollback();
            return { error: true, message: `Usuário com ID ${dadosEvento.usuario_id} não encontrado.` };
          }
        }

        // Verifica TipoEvento APENAS se foi informado
        if (dadosEvento.tipo_evento_id) {
          const tipoEvento = await TipoEvento.findByPk(dadosEvento.tipo_evento_id);
          if (!tipoEvento) {
            await t.rollback();
            return { error: true, message: `Tipo de Evento com ID ${dadosEvento.tipo_evento_id} não encontrado.` };
          }
        }

      } catch (error: any) {
        await t.rollback();
        return { error: true, message: "Erro ao verificar cliente/usuário/tipo de evento: " + error.message };
      }

      // --- 4. CRIAÇÃO DO EVENTO ---
      if (!dadosEvento.status) {
        dadosEvento.status = EventoStatusEnum.Orcamento;
      }

      const novoEvento = await Evento.create({
        ...dadosEvento,
        codigo: novoCodigo,
        // Garante que campos opcionais vão como undefined/null se não existirem no payload
        usuario_id: dadosEvento.usuario_id || null,
        tipo_evento_id: dadosEvento.tipo_evento_id || null,
        data_inicio: dadosEvento.data_inicio || null
      }, { transaction: t });


      // --- 5. CRIAÇÃO DOS FILHOS (Itens, Promotoras, Fornecedores) ---

      // Cria Itens
      if (itens && itens.length > 0) {
        const itensParaCriar = itens.map(item => ({
          ...item,
          evento_id: novoEvento.id,
          // Campos opcionais de Item
          descricao: item.descricao || null,
          tipo_unidade: item.tipo_unidade || null,
          quantidade: item.quantidade || null
        }));
        await ItemEvento.bulkCreate(itensParaCriar, { transaction: t });
      }

      // --- 6. COMMIT ---
      await t.commit();

      return this.findEventoById(novoEvento.id);

    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar evento/orçamento:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async findAllEventos(filtros: any = {}) {
    try {
      const where: any = {};

      if (filtros.status && filtros.status !== 'all') {
        where.status = filtros.status;
      }
      if (filtros.clienteId && filtros.clienteId !== 'all') {
        where.cliente_id = filtros.clienteId;
      }
      if (filtros.tipoEventoId && filtros.tipoEventoId !== 'all') {
        where.tipo_evento_id = filtros.tipoEventoId;
      }
      if (filtros.dataInicio || filtros.dataFim) {
        where.data_inicio = {};
        if (filtros.dataInicio) {
          where.data_inicio[Op.gte] = new Date(filtros.dataInicio);
        }
        if (filtros.dataFim) {
          where.data_inicio[Op.lte] = new Date(filtros.dataFim);
        }
      }

      const eventos = await Evento.findAll({
        where,
        include: [
          { model: Cliente, as: 'cliente', attributes: ['id', 'nome_fantasia'] },
          { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }
        ],
        order: [['id', 'DESC']]
      });
      return eventos;
    } catch (error: any) {
      console.error("Erro ao buscar eventos:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async findAllOrcamentos() {
    try {
      const eventos = await Evento.findAll({
        where: { status: EventoStatusEnum.Orcamento },
        include: [
          { model: Cliente, as: 'cliente', attributes: ['id', 'nome_fantasia'] },
          { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }
        ],
        order: [['data_inicio', 'DESC']]
      });
      return eventos;
    } catch (error: any) {
      console.error("Erro ao buscar orçamentos:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async findAllEventosList() {
    try {
      const eventos = await Evento.findAll({
        attributes: ['id', 'codigo', 'data_inicio'],
        include: [
          {
            model: Cliente,
            as: 'cliente',
            attributes: ['id', 'nome_fantasia']
          },
          {
            model: TipoEvento,
            as: 'tipo_evento',
            attributes: ['id', 'nome']
          }
        ],
        order: [['data_inicio', 'DESC']]
      });
      return eventos;
    } catch (error: any) {
      console.error("Erro ao buscar lista de eventos:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async findEventoById(id: number, page: number = 1, pageSize: number = 10, lightMode: boolean = false) {
    try {
      const currentPage = Math.max(1, page);
      const limit = Math.max(1, pageSize);
      const offset = (currentPage - 1) * limit;

      const totalFotos = await EventoFoto.count({
        where: { evento_id: id }
      });
      const totalPages = Math.ceil(totalFotos / limit);

      const evento = await Evento.findByPk(id, {
        include: [
          { model: Cliente, as: 'cliente' },
          { model: Usuario, as: 'usuario', attributes: { exclude: ['senha'] } },

          // --- NOVO: Traz os lançamentos e categorias ---
          {
            model: LancamentoFinanceiro,
            as: 'lancamentos',
            separate: true, // Otimização para não fazer um JOIN gigante
            order: [['data_vencimento', 'ASC']],
            include: [
              {
                model: CategoriaFinanceira,
                as: 'categoria_financeira',
                attributes: ['id', 'nome']
              }
            ]
          },
          // ----------------------------------------------

          {
            model: ItemEvento,
            as: 'itens',
            include: [{ model: Uniforme, as: 'uniforme' }]
          },
          { model: RegistroPonto, as: 'registros_ponto' },
          {
            model: EventoFoto,
            as: 'fotos',
            include: [{ model: Promotora, as: 'promotora', attributes: ['id', 'nome'] }],
            limit: limit,
            offset: offset,
            separate: true,
            order: [['data_upload', 'DESC']]
          } as any,
          {
            model: EventoPromotora,
            as: 'detalhesPromotoras',
            include: [
              { model: Promotora, as: 'promotora', attributes: { exclude: ['senha'] } },
              // --- ATUALIZADO: Inclui uniforme individual da promotora ---
              { model: Uniforme, as: 'uniforme' },
              {
                model: DiaTrabalhoPromotora,
                as: 'diarias',
                include: [
                  {
                    model: RespostaFormulario,
                    as: 'respostas_formulario',
                    include: [{ model: CampoFormulario, as: 'campo' }]
                  },
                  {
                    model: AjusteDiaria,
                    as: 'ajustes'
                  }
                ],
                order: [['data_trabalho', 'ASC']],
                separate: true
              }
            ]
          },
          {
            model: EventoFornecedor,
            as: 'detalhesFornecedores',
            include: [
              { model: Fornecedor, as: 'fornecedor' },
              {
                model: ItemEntregaFornecedor,
                as: 'itens_entrega',
                separate: true, // 🚀 Busca em query separada para evitar lentidão de JOIN
                order: [['data_hora_entrega', 'ASC']]
              }
            ]
          },
          {
            model: TipoEvento,
            as: 'tipo_evento',
            include: [
              {
                model: Formulario,
                as: 'formularios',
                include: [{
                  model: CampoFormulario,
                  as: 'campos'
                }]
              }
            ]
          }
        ],
        order: [
          [{ model: ItemEvento, as: 'itens' }, 'id', 'ASC'],
          [{ model: EventoFornecedor, as: 'detalhesFornecedores' }, 'id', 'ASC'],
          [
            { model: TipoEvento, as: 'tipo_evento' },
            { model: Formulario, as: 'formularios' },
            { model: CampoFormulario, as: 'campos' },
            'id',
            'ASC'
          ]
        ]
      });

      if (!evento) {
        return null;
      }

      // --- REFATORAÇÃO: Processamento de Status Atrasado ---
      const eventoData = evento.toJSON() as any;

      if (eventoData.lancamentos && eventoData.lancamentos.length > 0) {
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0); // Zera hora para comparar apenas data

        eventoData.lancamentos = eventoData.lancamentos.map((l: any) => {
          if (l.data_vencimento) {
            const dataVenc = new Date(l.data_vencimento);

            // Regra: É pendente E venceu antes de hoje?
            const isAtrasado = l.status === LancamentoStatusEnum.Pendente && dataVenc < hoje;

            if (isAtrasado) {
              l.status = 'atrasado'; // Status Virtual para o Front (Visualmente laranja)
              l.is_atrasado = true;
            } else {
              l.is_atrasado = false;
            }
          }
          return l;
        });
      }
      // -----------------------------------------------------

      const fotoPagination: PaginationInfo = {
        totalItems: totalFotos,
        totalPages: totalPages,
        currentPage: currentPage,
        pageSize: limit
      };

      return {
        evento: eventoData,
        fotoPagination: fotoPagination
      };

    } catch (error: any) {
      console.error(`Erro ao buscar evento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async aprovarEvento(id: number, usuarioId: number) {
    const t = await sequelize.transaction();
    try {
      const evento = await Evento.findByPk(id, { transaction: t });

      const cliente = await Cliente.findByPk(evento?.cliente_id);

      if (!evento) {
        await t.rollback();
        return { error: true, message: "Evento não encontrado." };
      }

      if (evento.status !== EventoStatusEnum.Orcamento) {
        await t.rollback();
        return { error: true, message: `O evento não pode ser aprovado. Status atual: ${evento.status}` };
      }

      await evento.update({ status: EventoStatusEnum.Aprovado }, { transaction: t });

      const novoLancamento = await LancamentoFinanceiro.create({
        tipo: LancamentoTipoEnum.Receber,
        categoria_entidade: CategoriaEntidadeEnum.Cliente,
        entidade_id: evento.cliente_id,
        descricao: `Recebimento ${cliente?.nome_fantasia}`,
        valor: evento.valor,
        data_vencimento: evento.previsao_recebimento,
        usuario_lancamento: usuarioId,
        evento_id: evento.id,
      }, { transaction: t });

      console.log("Iniciando envio de notificação (transação aberta)...");
      notificationService.notificarOrcamentoAprovado(evento.id)
        .then(() => console.log("Notificação de aprovação enviada com sucesso."))
        .catch(err => console.error("Erro ao enviar notificação de aprovação:", err.message));

      await t.commit();

      return {
        message: "Evento aprovado e Lançamento Financeiro criado com sucesso.",
        evento: evento,
        lancamento: novoLancamento
      };

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao aprovar evento ${id}:`, error);
      return { error: true, message: error.message || "Erro interno ao aprovar evento." };
    }
  }

  async finalizarEvento(id: number, usuarioId: number) {
    const t = await sequelize.transaction();
    try {
      const evento = await Evento.findByPk(id, {
        include: [
          {
            model: EventoPromotora,
            as: 'detalhesPromotoras',
            include: [
              {
                model: DiaTrabalhoPromotora,
                as: 'diarias',
                include: [
                  { model: AjusteDiaria, as: 'ajustes' }
                ],
                separate: true,
              },
              { 
                model: Promotora, 
                as: 'promotora', 
                attributes: { exclude: ['senha'] } }
            ],
            separate: true,
          },
          {
            model: EventoFornecedor,
            as: 'detalhesFornecedores',
            separate: true,
            include: [
              { 
                model: Fornecedor, 
                as: 'fornecedor' 
              }
            ]
          }
        ],
        transaction: t,
      }) as EventoComDetalhes | null;

      if (!evento) {
        await t.rollback();
        return { error: true, message: "Evento não encontrado." };
      }

      if (evento.status !== EventoStatusEnum.Aprovado) {
        await t.rollback();
        return { error: true, message: `O evento só pode ser finalizado no status '${EventoStatusEnum.Aprovado}'. Status atual: ${evento.status}` };
      }

      const lancamentosParaCriar = [];
      let totalPromotoras = 0;
      let totalFornecedores = 0;

      // Geração dos Lançamentos para PROMOTORAS
      for (const alocacao of evento.detalhesPromotoras) {
        const valorAPagar = calcularPagamentoPromotoraController(alocacao);
        totalPromotoras += valorAPagar;

        if (valorAPagar > 0) {
          lancamentosParaCriar.push({
            tipo: LancamentoTipoEnum.Pagar,
            categoria_entidade: CategoriaEntidadeEnum.Promotora,
            entidade_id: alocacao.promotora_id,
            descricao: `Pagamento da promotora ${alocacao.promotora?.nome}`,
            valor: valorAPagar,
            data_vencimento: alocacao.data_pagamento,
            usuario_lancamento: usuarioId,
            evento_id: evento.id,
            evento_promotora_id: alocacao.id,
          });
        }
      }

      // Geração dos Lançamentos para FORNECEDORES
      for (const associacao of evento.detalhesFornecedores) {
        const valor = parseFloat(associacao.valor as any || '0');
        totalFornecedores += valor;

        if (valor > 0) {
          lancamentosParaCriar.push({
            tipo: LancamentoTipoEnum.Pagar,
            categoria_entidade: CategoriaEntidadeEnum.Fornecedor,
            entidade_id: associacao.fornecedor_id,
            descricao: `Pagamento do fornecedor ${associacao.fornecedor?.nome}`,
            valor: valor,
            data_vencimento: associacao.data_previsao_pagamento,
            usuario_lancamento: usuarioId,
            evento_id: evento.id,
            evento_fornecedor_id: associacao.id,
          });
        }
      }

      if (lancamentosParaCriar.length > 0) {
        await LancamentoFinanceiro.bulkCreate(lancamentosParaCriar, { transaction: t });
      }

      const receitaTotal = parseFloat(evento.valor as any || '0');
      const custoTotal = totalPromotoras + totalFornecedores;

      const lucroBruto = receitaTotal - custoTotal;
      const impostos = lucroBruto > 0 ? lucroBruto * 0.15 : 0;
      const lucroLiquido = lucroBruto - impostos;

      await evento.update({
        status: EventoStatusEnum.Finalizado,
        lucro: lucroLiquido
      }, { transaction: t });

      console.log("Gerando e enviando relatório de fechamento...");
      
      await t.commit();

      notificationService.notificarRelatorioFinalizacao(evento.id, { transaction: t })
        .then(() => console.log("Relatório de finalização enviado com sucesso."))
        .catch(err => console.error("Erro ao enviar relatório de finalização:", err.message));


      return {
        message: `Evento finalizado e ${lancamentosParaCriar.length} lançamentos a pagar criados com sucesso.`,
        totalPromotoras,
        totalFornecedores,
        lucroBruto,
        impostos,
        lucroLiquido
      };

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao finalizar evento ${id}:`, error);
      return { error: true, message: error.message || "Erro interno ao finalizar evento." };
    }
  }

  async responderConvite(eventoId: number, promotoraId: number, novoStatus: PromotoraStatusAlocacaoEnum) {
    try {
      const alocacao = await EventoPromotora.findOne({
        where: {
          evento_id: eventoId,
          promotora_id: promotoraId
        }
      });

      if (!alocacao) {
        return { error: true, message: "Convite não encontrado. Você não está vinculada a este evento." };
      }

      const evento = await Evento.findByPk(eventoId);
      if (evento?.status === EventoStatusEnum.Finalizado || evento?.status === EventoStatusEnum.Orcamento) {
        return { error: true, message: `Não é possível responder convites de eventos com status: ${evento.status}` };
      }

      await alocacao.update({ status_alocacao: novoStatus });

      return {
        message: `Convite ${novoStatus === PromotoraStatusAlocacaoEnum.CONFIRMED ? 'aceito' : 'recusado'} com sucesso.`,
        status_atual: novoStatus,
        evento_id: eventoId
      };

    } catch (error: any) {
      console.error(`Erro ao responder convite do evento ${eventoId}:`, error);
      return { error: true, message: error.message || "Erro interno." };
    }
  }

  async updateEvento(id: number, data: any) {
    const t = await sequelize.transaction();
    try {
      const evento = await Evento.findByPk(id, { transaction: t });
      if (!evento) return { error: true, message: 'Evento não encontrado.' };

      const { itens, promotoras, fornecedores, ...dadosEvento } = data;

      // 1. Atualização dos Dados Básicos do Evento
      if (Object.keys(dadosEvento).length > 0) {
        // Aplica normalização de datas se necessário (usando suas funções auxiliares)
        await evento.update(dadosEvento, { transaction: t });
      }

      // 2. Sincronização Paralela de Entidades Filhas (Diff Logic)
      // Executa apenas o que foi enviado no payload
      await Promise.all([
        itens ? this.sincronizarItens(id, itens, t) : Promise.resolve(),
        promotoras ? this.sincronizarPromotoras(id, promotoras, t) : Promise.resolve(),
        fornecedores ? this.sincronizarFornecedores(id, fornecedores, t) : Promise.resolve()
      ]);

      await t.commit();

      // Retorna o evento atualizado em modo "light" para performance
      return this.findEventoById(id, 1, 10, true);
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar evento ${id}:`, error);
      return { error: true, message: error.message || "Erro interno na atualização." };
    }
  }

  /**
   * Sincroniza Itens do Evento sem deletar tudo.
   */
  private async sincronizarItens(eventoId: number, itensNovos: any[], t: Transaction) {
    const idsRecebidos = itensNovos.map(i => i.id).filter(Boolean);

    // Remove itens que não estão no novo payload
    await ItemEvento.destroy({
      where: {
        evento_id: eventoId,
        id: { [Op.notIn]: idsRecebidos }
      },
      transaction: t
    });

    // Atualiza existentes ou cria novos (Upsert manual para controle fino)
    for (const item of itensNovos) {
      const payload = {
        ...item,
        evento_id: eventoId,
        descricao: item.descricao ?? null,
        tipo_unidade: item.tipo_unidade ?? null,
        quantidade: item.quantidade ?? null
      };

      if (item.id) {
        await ItemEvento.update(payload, { where: { id: item.id, evento_id: eventoId }, transaction: t });
      } else {
        await ItemEvento.create(payload, { transaction: t });
      }
    }
  }

  /**
   * Sincroniza Fornecedores e seus Itens de Entrega.
   */
  private async sincronizarFornecedores(eventoId: number, fornecedoresNovos: any[], t: Transaction) {
    // 1. Identifica quais fornecedores permanecem (IDs recebidos)
    const idsFornecedoresRecebidos = fornecedoresNovos.map(f => f.fornecedor_id);

    // 2. Remove apenas as associações que não vieram no payload (Diferença)
    // Isso evita deletar fornecedores que não mudaram
    await EventoFornecedor.destroy({
      where: {
        evento_id: eventoId,
        fornecedor_id: { [Op.notIn]: idsFornecedoresRecebidos }
      },
      transaction: t
    });

    for (const f of fornecedoresNovos) {
      // 3. Upsert Cirúrgico na associação Evento-Fornecedor
      // Corrigido: Incluindo evento_id e fornecedor_id no 'defaults' para evitar erro de TS
      const [assoc] = await EventoFornecedor.findOrCreate({
        where: { evento_id: eventoId, fornecedor_id: f.fornecedor_id },
        defaults: {
          evento_id: eventoId,
          fornecedor_id: f.fornecedor_id,
          valor: f.valor,
          data_previsao_pagamento: f.data_previsao_pagamento
        },
        transaction: t
      });

      // Se já existia, atualizamos apenas se houver mudança de valor ou data
      if (!assoc.isNewRecord) {
        await assoc.update({
          valor: f.valor,
          data_previsao_pagamento: f.data_previsao_pagamento
        }, { transaction: t });
      }

      // 4. Sincronização de Itens de Entrega (Segundo Nível de Diff)
      if (f.itens_entrega) {
        const itensNovos = f.itens_entrega;
        const idsItensNovos = itensNovos.map((i: any) => i.id).filter(Boolean);

        // Remove apenas itens de entrega excluídos pelo usuário
        await ItemEntregaFornecedor.destroy({
          where: {
            evento_fornecedor_id: assoc.id,
            id: { [Op.notIn]: idsItensNovos }
          },
          transaction: t
        });

        // Atualiza ou Cria itens de entrega individualmente
        for (const item of itensNovos) {
          if (item.id) {
            await ItemEntregaFornecedor.update(item, {
              where: { id: item.id, evento_fornecedor_id: assoc.id },
              transaction: t
            });
          } else {
            await ItemEntregaFornecedor.create({
              ...item,
              evento_fornecedor_id: assoc.id
            }, { transaction: t });
          }
        }
      }
    }
  }

  // Método dentro de EventoController

  private async sincronizarPromotoras(evento_id: number, novasPromotoras: AssociacaoPromotora[], t: Transaction) {
    // 1. Busca as alocações atuais no banco para comparação
    const alocacoesAtuais = await EventoPromotora.findAll({
      where: { evento_id },
      include: [{ model: DiaTrabalhoPromotora, as: 'diarias' }],
      transaction: t
    }) as (EventoPromotora & { diarias: DiaTrabalhoPromotora[] })[];

    const promotorasAtuaisIds = alocacoesAtuais.map(a => a.promotora_id);
    const promotorasNovasIds = novasPromotoras.map(p => p.promotora_id);

    // --- 2. REMOÇÃO: Promotoras que saíram do evento ---
    for (const alocacao of alocacoesAtuais.filter(a => !promotorasNovasIds.includes(a.promotora_id))) {
      const diariaIds = alocacao.diarias.map(d => d.id);
      if (diariaIds.length > 0) {
        await RespostaFormulario.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t });
        await AjusteDiaria.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t });
      }
      await DiaTrabalhoPromotora.destroy({ where: { evento_promotora_id: alocacao.id }, transaction: t });
      await alocacao.destroy({ transaction: t });
    }

    // --- 3. CRIAÇÃO: Novas promotoras adicionadas ---
    for (const p of novasPromotoras.filter(p => !promotorasAtuaisIds.includes(p.promotora_id))) {
      const novaAlocacao = await EventoPromotora.create({
        evento_id,
        promotora_id: p.promotora_id,
        data_pagamento: p.data_pagamento || null,
        uniforme_id: p.uniforme_id || null
      }, { transaction: t });

      if (p.diarias && p.diarias.length > 0) {
        const diariasParaCriar = p.diarias.map(dia => ({
          data_trabalho: normalizeDateKey(dia.data_trabalho) as unknown as Date,
          cache_dia: dia.cache_dia,
          horario_inicio_previsto: dia.horario_inicio_previsto,
          horario_fim_previsto: dia.horario_fim_previsto,
          permite_intervalo: dia.permite_intervalo,
          tempo_intervalo_minutos: dia.tempo_intervalo_minutos || null,
          evento_promotora_id: novaAlocacao.id
        }));
        await DiaTrabalhoPromotora.bulkCreate(diariasParaCriar, { transaction: t });
      }

      // Notifica que foi pré-selecionada
      notificationService.notificarPromotoraPreSelecionada(evento_id, p.promotora_id)
        .then(() => console.log(`[Success] Notificação de pré-seleção enviada para ${p.promotora_id}`))
        .catch(err => console.error(`[Error] Falha ao notificar pré-seleção para ${p.promotora_id}:`, err.message));
    }

    // --- 4. ATUALIZAÇÃO: Promotoras que já estavam e permanecem no evento ---
    for (const p of novasPromotoras.filter(p => promotorasAtuaisIds.includes(p.promotora_id))) {
      const alocacaoExistente = alocacoesAtuais.find(a => a.promotora_id === p.promotora_id)!;
      let houveAlteracaoNaEscala = false;

      // A. Verifica mudanças na alocação (Uniforme ou Data de Pagamento)
      const mudouUniforme = Number(alocacaoExistente.uniforme_id) !== Number(p.uniforme_id);
      const mudouDataPagamento = !isSameDay(alocacaoExistente.data_pagamento, p.data_pagamento);

      if (mudouUniforme || mudouDataPagamento) {
        await alocacaoExistente.update({
          data_pagamento: p.data_pagamento || null,
          uniforme_id: p.uniforme_id || null
        }, { transaction: t });

        // Se mudar o uniforme, consideramos alteração de escala/instruções
        if (mudouUniforme) houveAlteracaoNaEscala = true;
      }

      // B. Mapeamento de Diárias para Comparação Refinada
      const diariasAtuaisMap = new Map(alocacaoExistente.diarias.map(d => [normalizeDateKey(d.data_trabalho), d]));
      const diariasNovasMap = new Map(p.diarias.map(d => [normalizeDateKey(d.data_trabalho), d]));

      // C. Verifica diárias removidas (Dia cancelado)
      for (const [dataStr, diariaAtual] of diariasAtuaisMap.entries()) {
        if (!diariasNovasMap.has(dataStr)) {
          await RespostaFormulario.destroy({ where: { dia_trabalho_id: diariaAtual.id }, transaction: t });
          await AjusteDiaria.destroy({ where: { dia_trabalho_id: diariaAtual.id }, transaction: t });
          await diariaAtual.destroy({ transaction: t });
          houveAlteracaoNaEscala = true;
        }
      }

      // D. Verifica diárias novas ou alteradas
      for (const [dataStr, diariaNova] of diariasNovasMap.entries()) {
        const diariaExistente = diariasAtuaisMap.get(dataStr);

        if (!diariaExistente) {
          // Novo dia adicionado à escala
          await DiaTrabalhoPromotora.create({
            data_trabalho: dataStr as unknown as Date,
            cache_dia: diariaNova.cache_dia,
            horario_inicio_previsto: diariaNova.horario_inicio_previsto,
            horario_fim_previsto: diariaNova.horario_fim_previsto,
            permite_intervalo: diariaNova.permite_intervalo,
            tempo_intervalo_minutos: diariaNova.tempo_intervalo_minutos || null,
            evento_promotora_id: alocacaoExistente.id
          }, { transaction: t });
          houveAlteracaoNaEscala = true;
        } else {
          // Compara campos críticos (Horários e Valor) com normalização
          const mudouHorarioInicio = normalizeTime(diariaExistente.horario_inicio_previsto) !== normalizeTime(diariaNova.horario_inicio_previsto);
          const mudouHorarioFim = normalizeTime(diariaExistente.horario_fim_previsto) !== normalizeTime(diariaNova.horario_fim_previsto);
          const mudouValor = Number(diariaExistente.cache_dia) !== Number(diariaNova.cache_dia);

          if (mudouHorarioInicio || mudouHorarioFim || mudouValor) {
            houveAlteracaoNaEscala = true;
          }

          // Atualiza a diária no banco (o Sequelize só executará o SQL se houver mudança real de campos)
          await diariaExistente.update({
            cache_dia: diariaNova.cache_dia,
            horario_inicio_previsto: diariaNova.horario_inicio_previsto,
            horario_fim_previsto: diariaNova.horario_fim_previsto,
            permite_intervalo: diariaNova.permite_intervalo,
            tempo_intervalo_minutos: diariaNova.tempo_intervalo_minutos || null
          }, { transaction: t });
        }
      }

      // E. Dispara notificação somente se algo relevante mudou
      if (houveAlteracaoNaEscala) {
        console.log(`[Background] Agendando notificação para Promotora ${p.promotora_id}`);

        // Chamamos sem await. O catch é obrigatório para não derrubar o servidor se a API falhar.
        notificationService.notificarAlteracaoEscalaPromotora(evento_id, p.promotora_id)
          .then(() => console.log(`[Success] Notificação enviada para ${p.promotora_id}`))
          .catch(err => console.error(`[Error] Falha ao notificar ${p.promotora_id}:`, err.message));
      }
    }
  }

  async deleteEvento(id: number) {
    const t = await sequelize.transaction();
    try {
      const evento = await Evento.findByPk(id, { transaction: t });
      if (!evento) {
        throw new Error('Evento não encontrado.');
      }

      const alocacoes = await EventoPromotora.findAll({ where: { evento_id: id }, attributes: ['id'], transaction: t });
      const alocacaoIds = alocacoes.map(a => a.id);

      const diarias = await DiaTrabalhoPromotora.findAll({ where: { evento_promotora_id: alocacaoIds }, attributes: ['id'], transaction: t });
      const diariaIds = diarias.map(d => d.id);

      if (diariaIds.length > 0) {
        await RespostaFormulario.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t });
        await AjusteDiaria.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t });
      }

      if (alocacaoIds.length > 0) {
        await DiaTrabalhoPromotora.destroy({ where: { evento_promotora_id: alocacaoIds }, transaction: t });
      }

      await EventoPromotora.destroy({ where: { evento_id: id }, transaction: t });

      await ItemEvento.destroy({ where: { evento_id: id }, transaction: t });
      await EventoFornecedor.destroy({ where: { evento_id: id }, transaction: t });
      await RegistroPonto.destroy({ where: { evento_id: id }, transaction: t });
      await EventoFoto.destroy({ where: { evento_id: id }, transaction: t });
      await LancamentoFinanceiro.destroy({ where: { evento_id: id }, transaction: t });

      await evento.destroy({ transaction: t });

      await t.commit();
      return { message: "Evento e todos os dados associados deletados com sucesso." };

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar evento com ID ${id}:`, error);
      const errorMessage = error.name === 'SequelizeForeignKeyConstraintError' ? error.message : "Erro desconhecido.";
      return { error: true, message: errorMessage };
    }
  }

  /**
   * Gera e retorna o PDF do Orçamento para Download
   */
  async downloadOrcamentoPdf(id: number, res: any) {
    try {
      const resultado = await this.findEventoById(id);

      if (!resultado || !resultado.evento) {
        return res.status(404).json({ error: true, message: 'Evento não encontrado.' });
      }

      const evento = resultado.evento;
      const pdfBuffer = await PdfService.gerarPdfOrcamento(evento);

      // Definir nome do arquivo: "Orcamento - Nome do Cliente.pdf"
      // Tratamento básico para evitar caracteres proibidos em nomes de arquivo
      const nomeCliente = evento.cliente?.nome_fantasia || 'Cliente';
      const nomeSanitizado = nomeCliente.replace(/[^\w\s\u00C0-\u00FF-]/g, '').trim();
      const filename = `Orcamento - ${nomeSanitizado}.pdf`;

      // Configura Headers para FORÇAR DOWNLOAD (attachment)
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`, // 'attachment' força o download
        'Content-Length': pdfBuffer.length
      });

      return res.send(pdfBuffer);

    } catch (error: any) {
      console.error(`Erro ao gerar PDF do evento ${id}:`, error);
      return res.status(500).json({ error: true, message: 'Erro ao gerar arquivo PDF.' });
    }
  }

  /**
   * Gera e retorna o PDF do Relatório de Fechamento para Download
   */
  async downloadRelatorioPdf(id: number, res: any) {
    try {
      // Reutilizamos o findEventoById pois ele já carrega:
      // - Detalhes das Promotoras (Diárias, Ajustes, Respostas)
      // - Detalhes dos Fornecedores (Itens de Entrega)
      // - Fotos (para contagem)
      const resultado = await this.findEventoById(id);

      if (!resultado || !resultado.evento) {
        return res.status(404).json({ error: true, message: 'Evento não encontrado.' });
      }

      const evento = resultado.evento;

      // Validação extra: geralmente relatórios são para eventos Aprovados ou Finalizados
      // Mas deixarei aberto caso queira ver uma prévia. Se quiser restringir:
      // if (evento.status === 'orcamento') { return res.status(400).json({ ... }) }

      const pdfBuffer = await PdfService.gerarPdfRelatorio(evento);

      // Definir nome do arquivo: "Relatorio - Codigo - NomeCliente.pdf"
      const nomeCliente = evento.cliente?.nome_fantasia || 'Cliente';
      const nomeSanitizado = nomeCliente.replace(/[^\w\s\u00C0-\u00FF-]/g, '').trim();
      const filename = `Relatorio_${evento.codigo}_${nomeSanitizado}.pdf`;

      // Configura Headers para FORÇAR DOWNLOAD
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': pdfBuffer.length
      });

      return res.send(pdfBuffer);

    } catch (error: any) {
      console.error(`Erro ao gerar PDF de Relatório do evento ${id}:`, error);
      return res.status(500).json({ error: true, message: 'Erro ao gerar arquivo PDF do relatório.' });
    }
  }
}

export default new EventoController();