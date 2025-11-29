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
  Sequencia
} from '../../models';
import { EventoCreationInterface } from '../../interfaces/Evento/EventoInterface';
import { ItemEventoCreationInterface } from '../../interfaces/Evento/ItemEventoInterface';
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';
import { Op } from 'sequelize';
import { LancamentoTipoEnum } from '../../enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../../enum/CategoriaEntidadeEnum';
import { PromotoraStatusAlocacaoEnum } from '../../enum/PromotoraStatusAlocacaoEnum';
import notificationService from '../../services/NotificationService';

type PaginationInfo = {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}
type DadosDiaria = {
  id?: number;
  data_trabalho: Date;
  cache_dia: number;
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

// 2. Interface que estende Evento e inclui as associações carregadas no include
interface EventoComDetalhes extends Evento {
  detalhesPromotoras: AlocacaoComDetalhes[];
  detalhesFornecedores: EventoFornecedor[];
}

// --- Tipo de Criação ATUALIZADO ---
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

interface AlocacaoComDetalhes extends EventoPromotora {
  diarias: (DiaTrabalhoPromotora & {
    ajustes: AjusteDiaria[]; // Diária tem muitos Ajustes
  })[]; // Alocação tem muitas Diárias
}

const forceUTC = (val: any): any => {
  // Se não existir valor, retorna null/undefined
  if (!val) return val;
  
  // Se for string, não estiver vazia e parecer uma data ISO sem fuso (sem Z, + ou - no fim)
  if (typeof val === 'string' && val.length > 10) {
    if (!val.endsWith('Z') && !val.includes('+') && !val.match(/-\d{2}:\d{2}$/)) {
        // Log para confirmar que interceptamos
        // console.log(`[FIX UTC] Convertendo ${val} para ${val}Z`);
        return `${val}Z`; // Retorna string com Z. O Sequelize converte para Date depois.
    }
  }
  return val;
};

// --- FUNÇÃO CORRIGIDA DE CÁLCULO DE PAGAMENTO DA PROMOTORA ---
const calcularPagamentoPromotoraController = (alocacao: AlocacaoComDetalhes): number => {
    let total = 0;

    (alocacao.diarias || []).forEach(diaria => {
        total += parseFloat(diaria.cache_dia as any || '0'); 
        
        // CORREÇÃO AQUI: Tipagem explícita (ajuste: AjusteDiaria)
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

    if (dadosEvento.data_inicio) dadosEvento.data_inicio = forceUTC(dadosEvento.data_inicio);
    if (dadosEvento.data_fim) dadosEvento.data_fim = forceUTC(dadosEvento.data_fim);

    // 1. Inicia a transação
    const t = await sequelize.transaction();

    try {

      // --- 2. GERAÇÃO DO CÓDIGO AUTO-INCREMENTAL ---
      const nomeSequencia = 'evento';
      let novoCodigo: string;

      // Busca a sequência dentro da transação e trava a linha para update
      // Isso é crucial para evitar que dois usuários peguem o mesmo número ao mesmo tempo.
      const sequencia = await Sequencia.findOne({
        where: { nome: nomeSequencia },
        transaction: t,
        lock: t.LOCK.UPDATE // Trava a linha até o fim da transação
      });

      if (!sequencia) {
        // Se a configuração 'evento' não existir na tabela 'sequencia'
        await t.rollback();
        return { error: true, message: `Configuração de sequência '${nomeSequencia}' não encontrada.` };
      }

      // Pega o valor atual e formata o novo código
      const valorAtual = sequencia.proximo_valor;
      // Usando 5 dígitos com 'padStart'. Ex: 1 -> "00001" => "OP00001"
      // Você pode ajustar o '5' para o número de dígitos desejado.
      novoCodigo = `OP${String(valorAtual).padStart(5, '0')}`;

      // Atualiza o valor na tabela de sequência para o próximo uso
      // Isso também fica dentro da transação.
      await sequencia.update({ proximo_valor: valorAtual + 1 }, { transaction: t });
      // --- FIM DA GERAÇÃO DO CÓDIGO ---


      // --- 3. VERIFICAÇÕES DE CHAVES ESTRANGEIRAS ---
      // (Mantido como antes, mas agora dentro do try/catch principal)
      try {
        const cliente = await Cliente.findByPk(dadosEvento.cliente_id);
        if (!cliente) return { error: true, message: `Cliente com ID ${dadosEvento.cliente_id} não encontrado.` };

        const usuario = await Usuario.findByPk(dadosEvento.usuario_id);
        if (!usuario) return { error: true, message: `Usuário com ID ${dadosEvento.usuario_id} não encontrado.` };

        const tipoEvento = await TipoEvento.findByPk(dadosEvento.tipo_evento_id);
        if (!tipoEvento) return { error: true, message: `Tipo de Evento com ID ${dadosEvento.tipo_evento_id} não encontrado.` };

      } catch (error: any) {
        // Se falhar aqui, o rollback principal (no catch externo) 
        // reverterá o incremento da sequência.
        return { error: true, message: "Erro ao verificar cliente/usuário/tipo de evento: " + error.message };
      }

      // --- 4. CRIAÇÃO DO EVENTO ---
      if (!dadosEvento.status) {
        dadosEvento.status = EventoStatusEnum.Orcamento;
      }

      // Cria o Evento injetando o novo código
      const novoEvento = await Evento.create({
        ...dadosEvento,
        codigo: novoCodigo
      }, { transaction: t });


      // --- 5. CRIAÇÃO DOS FILHOS (Itens, Promotoras, Fornecedores) ---

      // Cria Itens
      if (itens && itens.length > 0) {
        const itensParaCriar = itens.map(item => ({ ...item, evento_id: novoEvento.id }));
        await ItemEvento.bulkCreate(itensParaCriar, { transaction: t });
      }

      // Cria Alocações de Promotoras e Diárias
      if (promotoras && promotoras.length > 0) {
        for (const p of promotoras) {
          const alocacao = await EventoPromotora.create({
            evento_id: novoEvento.id,
            promotora_id: p.promotora_id,
            data_pagamento: p.data_pagamento || null
          }, { transaction: t });

          if (p.diarias && p.diarias.length > 0) {
            const diariasParaCriar = p.diarias.map(dia => ({
              data_trabalho: dia.data_trabalho,
              cache_dia: dia.cache_dia,
              horario_entrada: dia.horario_entrada || null,
              horario_saida: dia.horario_saida || null,
              horas_trabalhadas: dia.horas_trabalhadas || null,
              evento_promotora_id: alocacao.id
            }));
            await DiaTrabalhoPromotora.bulkCreate(diariasParaCriar, { transaction: t });
          }
        }
      }

      // Cria Associações de Fornecedores e Itens de Entrega
      if (fornecedores && fornecedores.length > 0) {
        for (const f of fornecedores) {
          const novaAssociacao = await EventoFornecedor.create({
            evento_id: novoEvento.id,
            fornecedor_id: f.fornecedor_id,
            valor: f.valor,
            data_previsao_pagamento: f.data_previsao_pagamento || null,
          }, { transaction: t });

          if (f.itens_entrega && f.itens_entrega.length > 0) {
            const itensParaCriar = f.itens_entrega.map(item => ({
              nome_produto: item.nome_produto,
              data_hora_entrega: item.data_hora_entrega,
              entregue: item.entregue || false,
              evento_fornecedor_id: novaAssociacao.id
            }));
            await ItemEntregaFornecedor.bulkCreate(itensParaCriar, { transaction: t });
          }
        }
      }

      // --- 6. COMMIT ---
      // Se todas as operações (Sequencia, Evento, Itens, Promotoras, Fornecedores)
      // deram certo, efetiva a transação.
      await t.commit();

      // Retorna o evento recém-criado com todos os dados
      return this.findEventoById(novoEvento.id);

    } catch (error: any) {
      // --- 7. ROLLBACK ---
      // Se qualquer etapa falhar, reverte TUDO.
      // (inclusive o incremento da sequência, evitando "gaps" nos códigos)
      await t.rollback();
      console.error("Erro ao criar evento/orçamento:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async findAllEventos(filtros: any = {}) {
    try {
      const where: any = {};

      // 2. Filtro de Status
      if (filtros.status && filtros.status !== 'all') {
        where.status = filtros.status;
      }

      // 3. Filtro de Cliente
      if (filtros.clienteId && filtros.clienteId !== 'all') {
        where.cliente_id = filtros.clienteId;
      }

      // 4. Filtro de Tipo de Evento
      if (filtros.tipoEventoId && filtros.tipoEventoId !== 'all') {
        where.tipo_evento_id = filtros.tipoEventoId;
      }

      // 5. Filtro de Data
      // (O frontend envia 'dataInicio' e 'dataFim')
      if (filtros.dataInicio || filtros.dataFim) {
        // Usamos 'data_inicio' do evento para o range
        where.data_inicio = {};
        if (filtros.dataInicio) {
          // Maior ou igual (>=) à data de início do filtro
          where.data_inicio[Op.gte] = new Date(filtros.dataInicio);
        }
        if (filtros.dataFim) {
          // Menor ou igual (<=) à data de fim do filtro
          where.data_inicio[Op.lte] = new Date(filtros.dataFim);
        }
      }

      const eventos = await Evento.findAll({
        where, // <-- 'where' object agora contém todos os filtros
        include: [
          { model: Cliente, as: 'cliente', attributes: ['id', 'nome_fantasia'] },
          { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }
        ],
        order: [['data_inicio', 'DESC']]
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
        order: [['data_inicio', 'DESC']] // Adicionado uma ordem padrão
      });
      return eventos;
    } catch (error: any) {
      console.error("Erro ao buscar orçamentos:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca eventos com dados mínimos para listas/selects.
   * Retorna ID, código, e nomes do cliente e tipo, 
   * além das listas de promotoras e fornecedores associados.
   */
  async findAllEventosList() {
    try {
      const eventos = await Evento.findAll({
        // 1. Seleciona campos leves do Evento
        attributes: ['id', 'codigo', 'data_inicio'], //

        include: [
          // 2. Traz o nome fantasia do Cliente (Relação 1-para-1, não duplica)
          {
            model: Cliente,
            as: 'cliente',
            attributes: ['id', 'nome_fantasia'] //
          },
          // 3. Traz o nome do Tipo de Evento (Relação 1-para-1, não duplica)
          {
            model: TipoEvento,
            as: 'tipo_evento',
            attributes: ['id', 'nome'] //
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

  /**
   * Busca um evento por ID com todos os detalhes aninhados.
   * (Consulta de formulários foi refatorada)
   */
  async findEventoById(id: number, page: number = 1, pageSize: number = 10) {
    try {
      // ... (lógica de paginação de fotos mantida) ...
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
          { model: ItemEvento, as: 'itens' },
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
              {
                model: DiaTrabalhoPromotora,
                as: 'diarias',
                include: [
                  {
                    model: RespostaFormulario,
                    as: 'respostas_formulario',
                    include: [{ model: CampoFormulario, as: 'campo', attributes: ['id', 'label', 'tipo_campo'] }]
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
                order: [['data_hora_entrega', 'ASC']],
                separate: true // Boa prática para listas 1-N aninhadas
              }
            ],
          },
          {
            model: TipoEvento, // 1. Inclui o TipoEvento
            as: 'tipo_evento',
            include: [ // 2. Aninha os Formulários do TipoEvento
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

      // --- Estrutura de Retorno (Mantida) ---
      if (!evento) {
        return null;
      }
      const eventoData = evento.toJSON();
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
      // --- Fim da Estrutura de Retorno ---

    } catch (error: any) {
      console.error(`Erro ao buscar evento com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async aprovarEvento(id: number, usuarioId: number) {
    const t = await sequelize.transaction();
    try {
      // 1. Buscar o evento para validação
      const evento = await Evento.findByPk(id, { transaction: t });

      if (!evento) {
        await t.rollback();
        // Erro de 'Não Encontrado'
        return { error: true, message: "Evento não encontrado." };
      }

      if (evento.status !== EventoStatusEnum.Orcamento) {
        await t.rollback();
        // Erro de 'Regra de Negócio/Bad Request'
        return { error: true, message: `O evento não pode ser aprovado. Status atual: ${evento.status}` };
      }

      // 2. Atualizar o status do Evento para 'aprovado'
      await evento.update({ status: EventoStatusEnum.Aprovado }, { transaction: t });

      // 3. Criar o Lançamento Financeiro (a Receber)
      const novoLancamento = await LancamentoFinanceiro.create({
        tipo: LancamentoTipoEnum.Receber,
        categoria_entidade: CategoriaEntidadeEnum.Cliente, // Evento referencia Cliente
        entidade_id: evento.cliente_id,
        descricao: `Recebimento do Evento: ${evento.codigo}`,
        valor: evento.valor,
        data_vencimento: evento.previsao_recebimento, // Reutilizando a previsão de recebimento do evento
        usuario_lancamento: usuarioId, // ID do usuário que aprovou (do token)
        evento_id: evento.id,
      }, { transaction: t });

      console.log("Iniciando envio de notificação (transação aberta)...");
      
      // Se isso falhar, vai pro CATCH lá embaixo e dá ROLLBACK em tudo
      await notificationService.notificarOrcamentoAprovado(evento.id);

      // Se chegou aqui, o WhatsApp foi enviado. Pode salvar no banco.
      await t.commit();
      
      // Retorno de sucesso
      return { 
        message: "Evento aprovado e Lançamento Financeiro criado com sucesso.",
        evento: evento, // Opcional: retornar o evento atualizado
        lancamento: novoLancamento // Opcional: retornar o lançamento criado
      };

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao aprovar evento ${id}:`, error);
      // Retorno de erro no padrão do Controller (500)
      return { error: true, message: error.message || "Erro interno ao aprovar evento." };
    }
  }

  async finalizarEvento(id: number, usuarioId: number) {
    const t = await sequelize.transaction();
    try {
      // 1. Buscar o Evento com TODOS os detalhes necessários (Promotoras, Diárias, Ajustes, Fornecedores)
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
                separate: true, // Garante que traga todos os filhos da diária
              }
            ],
            separate: true, // Garante que traga todas as alocações
          },
          {
            model: EventoFornecedor,
            as: 'detalhesFornecedores',
            separate: true,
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

      // 2. Geração dos Lançamentos para PROMOTORAS
      for (const alocacao of evento.detalhesPromotoras) {
        // Reutiliza a função existente para calcular o pagamento correto com ajustes
        const valorAPagar = calcularPagamentoPromotoraController(alocacao);
        totalPromotoras += valorAPagar;

        if (valorAPagar > 0) {
          lancamentosParaCriar.push({
            tipo: LancamentoTipoEnum.Pagar,
            categoria_entidade: CategoriaEntidadeEnum.Promotora,
            entidade_id: alocacao.promotora_id,
            descricao: `Pagamento de cachê e extras - Evento ${evento.codigo}`,
            valor: valorAPagar,
            data_vencimento: alocacao.data_pagamento,
            usuario_lancamento: usuarioId,
            evento_id: evento.id,
            evento_promotora_id: alocacao.id, 
          });
        }
      }

      // 3. Geração dos Lançamentos para FORNECEDORES
      for (const associacao of evento.detalhesFornecedores) {
        const valor = parseFloat(associacao.valor as any || '0');
        totalFornecedores += valor;

        if (valor > 0) {
          lancamentosParaCriar.push({
            tipo: LancamentoTipoEnum.Pagar,
            categoria_entidade: CategoriaEntidadeEnum.Fornecedor,
            entidade_id: associacao.fornecedor_id,
            descricao: `Pagamento por serviço - Evento ${evento.codigo}`,
            valor: valor,
            data_vencimento: associacao.data_previsao_pagamento, 
            usuario_lancamento: usuarioId,
            evento_id: evento.id,
            evento_fornecedor_id: associacao.id, 
          });
        }
      }

      // 4. Inserção em Massa dos Lançamentos
      if (lancamentosParaCriar.length > 0) {
        await LancamentoFinanceiro.bulkCreate(lancamentosParaCriar, { transaction: t });
      }

      const receitaTotal = parseFloat(evento.valor as any || '0');
      const custoTotal = totalPromotoras + totalFornecedores;
      
      const lucroBruto = receitaTotal - custoTotal;
      
      // Calcula 15% apenas se houver lucro positivo
      const impostos = lucroBruto > 0 ? lucroBruto * 0.15 : 0;
      
      const lucroLiquido = lucroBruto - impostos;

      // 5. Atualização do Status E DO LUCRO LÍQUIDO
      await evento.update({
        status: EventoStatusEnum.Finalizado,
        lucro: lucroLiquido // Salvamos o que sobra de verdade no caixa
      }, { transaction: t });

      console.log("Gerando e enviando relatório de fechamento...");
      
      // Passamos a transação 't' para que o serviço leia o status 'Finalizado'
      // e os dados financeiros consistentes.
      await notificationService.notificarRelatorioFinalizacao(evento.id, { transaction: t });

      await t.commit();
      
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

  /**
   * Permite que a promotora responda ao convite de alocação.
   * Recebe diretamente o ID da promotora vindo do token.
   */
  async responderConvite(eventoId: number, promotoraId: number, novoStatus: PromotoraStatusAlocacaoEnum) {
    try {
      // 1. Busca a alocação específica cruzando o Evento e o ID da Promotora (do token)
      const alocacao = await EventoPromotora.findOne({
        where: {
          evento_id: eventoId,
          promotora_id: promotoraId
        }
      });

      if (!alocacao) {
        // Se não achar, é porque essa promotora específica não foi convidada para esse evento
        return { error: true, message: "Convite não encontrado. Você não está vinculada a este evento." };
      }

      // 2. (Opcional) Verifica se o evento ainda está ativo/editável
      const evento = await Evento.findByPk(eventoId);
      if (evento?.status === EventoStatusEnum.Finalizado || evento?.status === EventoStatusEnum.Orcamento) {
        return { error: true, message: `Não é possível responder convites de eventos com status: ${evento.status}` };
      }

      // 3. Atualiza o status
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

  /**
   * Atualiza um evento e sincroniza todos os seus filhos.
   * (Sincronização de formulários foi removida)
   */
  async updateEvento(id: number, data: Partial<EventoCompletoCreation>) {
    const t = await sequelize.transaction();
    try {
      const evento = await Evento.findByPk(id);
      if (!evento) throw new Error('Evento não encontrado.');

      // Destruturação atualizada (sem 'formularios')
      const { itens, promotoras, fornecedores, ...dadosEvento } = data;

      if (dadosEvento.data_inicio) dadosEvento.data_inicio = forceUTC(dadosEvento.data_inicio);
      if (dadosEvento.data_fim) dadosEvento.data_fim = forceUTC(dadosEvento.data_fim);

      // 1. Atualiza dados do Evento
      await evento.update(dadosEvento, { transaction: t });

      // 2. Sincroniza Itens (Mantido)
      if (itens) {
        await ItemEvento.destroy({ where: { evento_id: id }, transaction: t });
        if (itens.length > 0) {
          const itensParaCriar = itens.map(item => ({ ...item, id: undefined, evento_id: id }));
          await ItemEvento.bulkCreate(itensParaCriar, { transaction: t });
        }
      }

      // 3. Sincroniza Promotoras e Diárias (Mantido)
      if (promotoras) {
        await this.sincronizarPromotoras(id, promotoras, t);
      }

      // 4. Sincroniza Formulários (REMOVIDO)
      // if (formularios) {
      //   await this.sincronizarFormularios(id, formularios, t);
      // }

      // 5. Sincroniza Fornecedores (Mantido)
      if (fornecedores) {
        await this.sincronizarFornecedores(id, fornecedores, t);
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
   * Método auxiliar para sincronizar promotoras e diárias (lógica de diff).
   * (Mantido)
   */
  private async sincronizarPromotoras(evento_id: number, novasPromotoras: AssociacaoPromotora[], t: Transaction) {
    const alocacoesAtuais = await EventoPromotora.findAll({
      where: { evento_id },
      include: [{ model: DiaTrabalhoPromotora, as: 'diarias' }],
      transaction: t
    }) as (EventoPromotora & { diarias: DiaTrabalhoPromotora[] })[];

    const promotorasAtuaisIds = alocacoesAtuais.map(a => a.promotora_id);
    const promotorasNovasIds = novasPromotoras.map(p => p.promotora_id);

    // 2. DELETAR
    for (const alocacao of alocacoesAtuais.filter(a => !promotorasNovasIds.includes(a.promotora_id))) {
      const diariaIds = alocacao.diarias.map(d => d.id);
      if (diariaIds.length > 0) {
        await RespostaFormulario.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t });
        await AjusteDiaria.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t });
      }
      await DiaTrabalhoPromotora.destroy({ where: { evento_promotora_id: alocacao.id }, transaction: t });
      await alocacao.destroy({ transaction: t });
    }

    // 3. CRIAR
    for (const p of novasPromotoras.filter(p => !promotorasAtuaisIds.includes(p.promotora_id))) {
      const novaAlocacao = await EventoPromotora.create({ 
        evento_id, 
        promotora_id: p.promotora_id,
        data_pagamento: p.data_pagamento || null 
      }, { transaction: t });
      if (p.diarias && p.diarias.length > 0) {
        const diariasParaCriar = p.diarias.map(dia => ({
          data_trabalho: normalizeDateKey(dia.data_trabalho) as unknown as Date,
          cache_dia: dia.cache_dia,
          horario_entrada: dia.horario_entrada || null,
          horario_saida: dia.horario_saida || null,
          horas_trabalhadas: dia.horas_trabalhadas || null,
          evento_promotora_id: novaAlocacao.id
        }));
        await DiaTrabalhoPromotora.bulkCreate(diariasParaCriar, { transaction: t });
      }

      await notificationService.notificarPromotoraPreSelecionada(
        evento_id, 
        p.promotora_id, 
        { transaction: t }
      );
    }

    // 4. ATUALIZAR
    for (const p of novasPromotoras.filter(p => promotorasAtuaisIds.includes(p.promotora_id))) {
      const alocacaoExistente = alocacoesAtuais.find(a => a.promotora_id === p.promotora_id)!;

      if (alocacaoExistente.data_pagamento !== p.data_pagamento) {
        await alocacaoExistente.update({
          data_pagamento: p.data_pagamento || null
        }, { transaction: t });
      }
      
      const diariasAtuaisMap = new Map(alocacaoExistente.diarias.map(d => [
        normalizeDateKey(d.data_trabalho),
        d
      ]));
      const diariasNovasMap = new Map(p.diarias.map(d => [
        normalizeDateKey(d.data_trabalho),
        d
      ]));

      for (const [dataStr, diariaAtual] of diariasAtuaisMap.entries()) {
        if (!diariasNovasMap.has(dataStr)) {
          await RespostaFormulario.destroy({ where: { dia_trabalho_id: diariaAtual.id }, transaction: t });
          await AjusteDiaria.destroy({ where: { dia_trabalho_id: diariaAtual.id }, transaction: t });
          await diariaAtual.destroy({ transaction: t });
        }
      }

      for (const [dataStr, diariaNova] of diariasNovasMap.entries()) {
        const diariaExistente = diariasAtuaisMap.get(dataStr);

        if (!diariaExistente) {
          await DiaTrabalhoPromotora.create({
            data_trabalho: dataStr as unknown as Date,
            cache_dia: diariaNova.cache_dia,
            horario_entrada: diariaNova.horario_entrada || null,
            horario_saida: diariaNova.horario_saida || null,
            horas_trabalhadas: diariaNova.horas_trabalhadas || null,
            evento_promotora_id: alocacaoExistente.id
          }, { transaction: t });
        } else {
          // Bloco de "ATUALIZAR"
          await diariaExistente.update({
            cache_dia: diariaNova.cache_dia,
            horario_entrada: diariaNova.horario_entrada || null,
            horario_saida: diariaNova.horario_saida || null,
            horas_trabalhadas: diariaNova.horas_trabalhadas || null
          }, { transaction: t });
        }
      }
    }
  }

  private async sincronizarFornecedores(
    evento_id: number,
    novosFornecedores: AssociacaoFornecedor[],
    t: Transaction
  ) {
    // ... (Toda a lógica deste método permanece a mesma)
    try {
      // 1. Destrói associações antigas (e os itens filhos via onDelete: 'CASCADE')
      await EventoFornecedor.destroy({
        where: { evento_id: evento_id },
        transaction: t
      });

      // 2. Recria as associações e seus novos itens
      if (novosFornecedores && novosFornecedores.length > 0) {
        // --- SUBSTITUA A LÓGICA ANTERIOR POR ISTO ---
        for (const f of novosFornecedores) {
          // 2a. Cria a associação
          const novaAssociacao = await EventoFornecedor.create({
            evento_id: evento_id,
            fornecedor_id: f.fornecedor_id,
            valor: f.valor,
            data_previsao_pagamento: f.data_previsao_pagamento || null,
          }, { transaction: t });

          // 2b. Cria os itens
          if (f.itens_entrega && f.itens_entrega.length > 0) {
            const itensParaCriar = f.itens_entrega.map(item => ({
              id: undefined, // Garante que é novo, caso tenha vindo um ID do front
              nome_produto: item.nome_produto,
              data_hora_entrega: item.data_hora_entrega,
              entregue: item.entregue || false,
              evento_fornecedor_id: novaAssociacao.id
            }));
            await ItemEntregaFornecedor.bulkCreate(itensParaCriar, { transaction: t });
          }
        }
        // --- FIM DA SUBSTITUIÇÃO ---
      }
    } catch (error: any) {
      console.error(`Erro ao sincronizar fornecedores para o evento ${evento_id}:`, error);
      throw new Error(`Falha ao sincronizar fornecedores: ${error.message}`);
    }
  }

  /**
   * Deleta um evento.
   * (Deleção de formulários foi removida)
   */
  async deleteEvento(id: number) {
    const t = await sequelize.transaction();
    try {
      // 1. Verifica se o evento existe (Mantido)
      const evento = await Evento.findByPk(id, { transaction: t });
      if (!evento) {
        throw new Error('Evento não encontrado.');
      }

      // 2. Coleta IDs (Lógica de formulário removida)
      const alocacoes = await EventoPromotora.findAll({ where: { evento_id: id }, attributes: ['id'], transaction: t });
      const alocacaoIds = alocacoes.map(a => a.id);

      const diarias = await DiaTrabalhoPromotora.findAll({ where: { evento_promotora_id: alocacaoIds }, attributes: ['id'], transaction: t });
      const diariaIds = diarias.map(d => d.id);

      // --- Lógica de Formulário/Campo REMOVIDA daqui ---

      // 3. Deleta em ordem reversa

      // 3a. Netos da Promotora (Mantido)
      if (diariaIds.length > 0) {
        await RespostaFormulario.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t });
        await AjusteDiaria.destroy({ where: { dia_trabalho_id: diariaIds }, transaction: t });
      }

      // 3b. Filhos da Promotora (Mantido)
      if (alocacaoIds.length > 0) {
        await DiaTrabalhoPromotora.destroy({ where: { evento_promotora_id: alocacaoIds }, transaction: t });
      }

      // 3c. Filhos do Evento (Mantido)
      await EventoPromotora.destroy({ where: { evento_id: id }, transaction: t });

      // 3d/3e. Deleção de Campos e Formulários REMOVIDA daqui

      // 3f. Outros Filhos Diretos do Evento (Mantido)
      await ItemEvento.destroy({ where: { evento_id: id }, transaction: t });
      await EventoFornecedor.destroy({ where: { evento_id: id }, transaction: t });
      await RegistroPonto.destroy({ where: { evento_id: id }, transaction: t });
      await EventoFoto.destroy({ where: { evento_id: id }, transaction: t });
      await LancamentoFinanceiro.destroy({ where: { evento_id: id }, transaction: t });

      // 4. Finalmente, deleta o Evento (Mantido)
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
}

export default new EventoController();