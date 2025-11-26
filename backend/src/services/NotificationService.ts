import { Transaction } from 'sequelize';
import { Evento, Cliente, TipoEvento, ItemEvento, Endereco, Promotora, EventoPromotora, DiaTrabalhoPromotora, RegistroPonto, AjusteDiaria, EventoFornecedor, Fornecedor, LancamentoFinanceiro, Usuario } from '../models';
import { EvolutionService } from './EvolutionService';
import pdfService from './PdfService';
import fs from 'fs'; 
import fsPromises from 'fs/promises'; 
import path from 'path';
import { TipoRegistroEnum } from '../enum/TipoRegistroEnum';
import { FornecedorInterface } from '../interfaces/Fornecedor/FornecedorInterface';
import { LancamentoTipoEnum } from '../enum/LancamentoTipoEnum';
import { TipoNotificacaoEnum } from '../enum/TipoNotificacaoEnum';
import { Op } from 'sequelize';

class NotificationService {
  private whatsapp: EvolutionService;
  private baseUrlFrontend: string;
  private tempDir: string;

  constructor() {
    this.whatsapp = new EvolutionService();
    this.baseUrlFrontend = 'https://projeto-oppus-app.lwcbm0.easypanel.host/promotora/login';
    this.tempDir = path.resolve(__dirname, '..', '..', 'temp');

    // Garante que a pasta exista
    this.tempDir = path.resolve(process.cwd(), 'temp');

    // Verifica e Cria a pasta de forma SÍNCRONA ao iniciar a aplicação
    // Isso garante que a pasta exista antes de qualquer método ser chamado
    try {
      if (!fs.existsSync(this.tempDir)) {
        console.log(`[NotificationService] Pasta 'temp' não encontrada. Criando em: ${this.tempDir}`);
        fs.mkdirSync(this.tempDir, { recursive: true });
      }
    } catch (error) {
      console.error(`[NotificationService] ERRO CRÍTICO ao criar pasta temp:`, error);
      // Opcional: dependendo da severidade, você poderia dar um throw aqui para impedir o app de subir sem permissão de escrita
    }
  }

  private async buscarDestinatarios(tipo: TipoNotificacaoEnum): Promise<string[]> {
    try {
      // Busca usuários onde o JSON contém a chave do tipo como true
      // No Postgres/Sequelize a sintaxe para JSONB pode variar levemente, mas o padrão é:
      const usuarios = await Usuario.findAll({
        where: {
          // Opção 1 (Sintaxe de caminho JSON do Sequelize):
          [`configuracao_notificacoes.${tipo}`]: true,
          
          // Garante que tem telefone cadastrado
          numero_telefone: { [Op.ne]: null } 
        },
        attributes: ['numero_telefone']
      });

      // Retorna array limpo de strings: ["5562...", "5562..."]
      return usuarios
        .map(u => u.numero_telefone)
        .filter((t): t is string => !!t); // Remove nulos/undefined se passar

    } catch (error) {
      console.error(`[Notification] Erro ao buscar destinatários para ${tipo}:`, error);
      return []; // Falha segura: retorna vazio para não quebrar o fluxo
    }
  }


  async notificarOrcamentoAprovado(eventoId: number) {
    let pdfPath = '';

    try {
      const evento = await Evento.findByPk(eventoId, {
        include: [
          {
            model: Cliente,
            as: 'cliente',
            attributes: ['nome_fantasia', 'cnpj', 'telefone_empresa'],
            include: [{ model: Endereco, as: 'endereco' }]
          },
          { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] },
          { model: ItemEvento, as: 'itens' }
        ]
      });

      if (!evento) return;

      const dataFormatada = new Date(evento.data_inicio).toLocaleDateString('pt-BR');

      let listaItens = "Nenhum item cadastrado.";
      if (evento.itens && evento.itens.length > 0) {
        listaItens = evento.itens
          .map(item => `- ${item.quantidade} ${item.tipo_unidade} ${item.descricao}`)
          .join('\n');
      }

      const mensagem =
        `*Orçamento aprovado*
Cliente: ${evento.cliente?.nome_fantasia || 'N/A'}
Evento: ${evento.codigo} – ${evento.tipo_evento?.nome || 'Geral'}
Datas: ${dataFormatada}
Inclusos:
${listaItens}

📄 *Segue em anexo o PDF oficial do orçamento.*`;

      // --- CORREÇÃO DO CAMINHO TEMP ---
      const fileName = `orcamento_${evento.codigo}_${Date.now()}.pdf`;

      // Usa process.cwd() para garantir que pega a raiz do projeto (backend/)
      const tempDir = path.resolve(process.cwd(), 'temp');

      pdfPath = path.join(this.tempDir, fileName);

      console.log(`[Notification] Gerando PDF em: ${pdfPath}`);

      await pdfService.gerarPdfOrcamento(evento.toJSON(), pdfPath);

      // Envio (Hardcoded por enquanto)
      //const destinatarios = ["5562984883324"];

      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.ORCAMENTO_APROVADO);

      await this.whatsapp.sendText(destinatarios, mensagem);

      await this.whatsapp.sendLocalFile(
        destinatarios,
        pdfPath,
        "application/pdf",
        fileName,
        mensagem
      );

      console.log(`[Notification] Notificação enviada.`);

    } catch (error: any) {
      console.error("[Notification] Erro no fluxo de notificação:", error);
      throw new Error(`Falha no envio do WhatsApp: ${error.message || 'Erro desconhecido'}`);
    } finally {
      if (pdfPath) {
        try {
          // MUDANÇA 5: Usa fsPromises (o alias que criamos) para deletar de forma assíncrona
          await fsPromises.unlink(pdfPath);
          console.log(`[Notification] Arquivo temporário removido.`);
        } catch (unlinkError) {
          // Ignora erro se arquivo não existir
        }
      }
    }
  }

  async notificarPromotoraPreSelecionada(
    eventoId: number,
    promotoraId: number,
    options?: { transaction?: Transaction }
  ) {
    try {
      // 1. Busca Dados do Evento e da Promotora
      // Precisamos buscar a alocação para pegar as diárias cadastradas
      const alocacao = await EventoPromotora.findOne({
        where: { evento_id: eventoId, promotora_id: promotoraId },
        include: [
          {
            model: Evento,
            as: 'evento',
            attributes: ['codigo', 'data_inicio'],
            include: [{ model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }]
          },
          {
            model: Promotora,
            as: 'promotora',
            attributes: ['nome', 'telefone']
          },
          {
            model: DiaTrabalhoPromotora,
            as: 'diarias',
            attributes: ['data_trabalho', 'cache_dia'],
            order: [['data_trabalho', 'ASC']]
          }
        ],
        transaction: options?.transaction // CRUCIAL: Usa a transação para ver dados recém-criados
      });

      if (!alocacao || !alocacao.evento || !alocacao.promotora) {
        throw new Error("Dados da alocação não encontrados para notificação.");
      }

      const { evento, promotora, diarias } = alocacao;

      // 2. Formatar Lista de Diárias
      // Ex: "10/11 - R$ 150,00"
      let listaDatas = "Datas a definir";
      if (diarias && diarias.length > 0) {
        listaDatas = diarias.map(dia => {
          // data_trabalho vem como string YYYY-MM-DD (DATEONLY) ou Date
          const dataObj = new Date(dia.data_trabalho);
          // Ajuste de fuso simples para garantir dia correto se vier UTC
          const diaFormatado = dataObj.toLocaleDateString('pt-BR', { timeZone: 'UTC' });

          const valorFormatado = new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
          }).format(Number(dia.cache_dia));

          return `• ${diaFormatado}: ${valorFormatado}`;
        }).join('\n');
      }

      // 3. Montar Mensagem
      // Link fictício para confirmação
      const linkConfirmacao = `https://projeto-oppus-app.lwcbm0.easypanel.host/promotora/login`;

      const mensagem =
        `Olá ${promotora.nome}, você foi pré-selecionada!

🎭 *Evento:* ${evento.codigo} – ${evento.tipo_evento?.nome || 'Evento'}
📅 *Cronograma:*
${listaDatas}

👇 *Acesse o link para confirmar sua presença:*
${linkConfirmacao}`;

      // 4. Enviar WhatsApp
      console.log(`[Notification] Enviando convite para Promotora ${promotora.nome} (${promotora.telefone})`);

      await this.whatsapp.sendText(promotora.telefone, mensagem);

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar promotora ${promotoraId}:`, error.message);
      // Aqui decidimos: Se o WhatsApp falhar, cancela a inserção da promotora no banco?
      // Se sim: throw error.
      // Se não (apenas loga e continua): não dê throw.
      // Baseado no seu pedido anterior ("desfazer tudo"), vou dar throw.
      throw new Error(`Falha ao enviar WhatsApp para promotora: ${error.message}`);
    }
  }

  async notificarResumoAmanhaEquipe(eventos: Evento[]) {
    if (eventos.length === 0) return;

    try {
      const listaEventos = eventos.map(ev => {
        const hora = new Date(ev.data_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
        return `• [${ev.codigo}] – ${ev.tipo_evento?.nome} – ${hora}`;
      }).join('\n');

      const mensagem =
        `*3. Eventos de Amanhã* 📅
Equipe, segue o resumo:

${listaEventos}`;

      //const destinatarios = ["5562984883324"];
      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE);

      if (destinatarios.length > 0) {
        console.log(`[Notification] Enviando resumo de amanhã para equipe.`);
        await this.whatsapp.sendText(destinatarios, mensagem);
      }
    } catch (error: any) {
      console.error(`[Notification] Erro ao enviar resumo equipe: ${error.message}`);
    }
  }

  /**
   * 3b. Lembrete Individual Promotora (Mantido igual, não tinha erro aqui)
   */
  async notificarLembretePromotoraAmanha(evento: Evento, promotora: Promotora) {
    try {
      const linkConfirmacao = `${this.baseUrlFrontend}/confirmar-evento/${evento.codigo}`;
      const hora = new Date(evento.data_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });

      const mensagem =
        `*Lembrete de Evento* ⏰
Olá ${promotora.nome}, lembrete:

Evento: *${evento.codigo}* – ${evento.tipo_evento?.nome}
Começa amanhã às *${hora}*.

Você confirma sua presença? 👇
${linkConfirmacao}`;

      await this.whatsapp.sendText(promotora.telefone, mensagem);
    } catch (error: any) {
      console.error(`[Notification] Erro ao lembrar promotora ${promotora.nome}: ${error.message}`);
    }
  }

  /**
   * 3c. Lembretes de Contagem Regressiva (6h, 1h, Agora)
   */
  async notificarContagemRegressiva(evento: Evento, tipo: '6h' | '1h' | 'agora') {
    try {
      const destinatariosEquipe = ["5562984883324"];

      let mensagemEquipe = "";
      const hora = new Date(evento.data_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });

      if (tipo === '6h') {
        mensagemEquipe = `⏰ *Lembrete 6h*: O evento [${evento.codigo}] começa em 6 horas (às ${hora}).`;

        // Notificar Promotoras (Agora o TS reconhece detalhesPromotoras por causa da correção no Model)
        if (evento.detalhesPromotoras && evento.detalhesPromotoras.length > 0) {
          for (const alocacao of evento.detalhesPromotoras) {
            if (alocacao.promotora) {
              const msgPromotora = `⏰ Olá ${alocacao.promotora.nome}, faltam 6 horas para o evento *${evento.codigo}*. Prepare-se!`;
              await this.whatsapp.sendText(alocacao.promotora.telefone, msgPromotora);
            }
          }
        }

      } else if (tipo === '1h') {
        mensagemEquipe = `⚠️ *Lembrete 1h*: O evento [${evento.codigo}] começa em 1 hora!`;
      } else if (tipo === 'agora') {
        mensagemEquipe = `🔴 *AGORA*: O evento [${evento.codigo}] está começando. Bom trabalho a todos!`;
      }

      if (mensagemEquipe && destinatariosEquipe.length > 0) {
        await this.whatsapp.sendText(destinatariosEquipe, mensagemEquipe);
      }

    } catch (error: any) {
      console.error(`[Notification] Erro no lembrete ${tipo} do evento ${evento.codigo}: ${error.message}`);
    }
  }

  /**
   * Tópico 4: Check-in da Promotora (e outros registros de ponto)
   * Notifica Júlia e Ceci (Equipe)
   */
  async notificarRegistroPonto(registroId: number, options?: { transaction?: Transaction }) {
    try {
      // 1. Busca o registro com os dados da Promotora e do Evento
      const registro = await RegistroPonto.findByPk(registroId, {
        include: [
          { model: Promotora, as: 'promotora', attributes: ['nome'] },
          { model: Evento, as: 'evento', attributes: ['codigo'] }
        ],
        transaction: options?.transaction
      });

      if (!registro || !registro.promotora || !registro.evento) {
        throw new Error("Registro de ponto incompleto para notificação.");
      }

      // 2. Formata a Hora
      const hora = new Date(registro.hora_registro).toLocaleTimeString('pt-BR', {
        hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo'
      });

      // 3. Define o texto da ação baseado no tipo
      let acaoDescricao = "";
      let titulo = "";

      switch (registro.tipo_registro) {
        case TipoRegistroEnum.Entrada:
          titulo = "Check-in Realizado ✅";
          acaoDescricao = "iniciou o evento";
          break;
        case TipoRegistroEnum.Saida:
          titulo = "Check-out Realizado 🏁";
          acaoDescricao = "finalizou o evento";
          break;
        case TipoRegistroEnum.InicioIntervalo:
          titulo = "Pausa Iniciada ⏸️";
          acaoDescricao = "saiu para intervalo no evento";
          break;
        case TipoRegistroEnum.FimIntervalo:
          titulo = "Retorno de Pausa ▶️";
          acaoDescricao = "retornou do intervalo no evento";
          break;
        default:
          titulo = "Registro de Ponto 📍";
          acaoDescricao = "registrou ponto no evento";
      }

      // 4. Monta a Mensagem
      // Padrão solicitado:
      // Promotora [nome] iniciou o evento [código].
      // Check-in realizado às [hora].
      const mensagem =
        `*${titulo}*
Promotora *${registro.promotora.nome}* ${acaoDescricao} *${registro.evento.codigo}*.
Registro realizado às *${hora}*.`;

      // 5. Envia para a Equipe
      // (Usando o array hardcoded conforme solicitado)
      //const destinatarios = ["5562984883324"];
      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.REGISTRO_PONTO);

      console.log(`[Notification] Enviando alerta de ponto (${registro.tipo_registro}) da promotora ${registro.promotora.nome}`);
      await this.whatsapp.sendText(destinatarios, mensagem);

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar ponto: ${error.message}`);
      // Lança erro para fazer Rollback se o WhatsApp falhar (conforme regra de negócio estrita)
      throw new Error(`Falha ao enviar notificação de ponto: ${error.message}`);
    }
  }

  async notificarRelatorioFinalizacao(eventoId: number, options?: { transaction?: Transaction }) {
    try {
      // 1. Busca Profunda para montar o relatório
      const evento = await Evento.findByPk(eventoId, {
        include: [
          { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
          { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] },
          {
            model: EventoPromotora,
            as: 'detalhesPromotoras',
            include: [
              { model: Promotora, as: 'promotora', attributes: ['nome'] },
              {
                model: DiaTrabalhoPromotora,
                as: 'diarias',
                include: [{ model: AjusteDiaria, as: 'ajustes' }]
              }
            ]
          },
          {
            model: EventoFornecedor,
            as: 'detalhesFornecedores',
            include: [{ model: Fornecedor, as: 'fornecedor' }]
          }
        ],
        transaction: options?.transaction
      });

      if (!evento) throw new Error("Evento não encontrado para relatório.");

      // 2. Cálculos para exibição no texto

      // --- Promotoras ---
      let textoPromotoras = "";
      let totalPagoPromotoras = 0;

      if (evento.detalhesPromotoras && evento.detalhesPromotoras.length > 0) {
        textoPromotoras = evento.detalhesPromotoras.map(alocacao => {
          let totalDestaPromotora = 0;
          const datasTrabalhadas: string[] = [];

          if (alocacao.diarias) {
            alocacao.diarias.forEach(dia => {
              totalDestaPromotora += Number(dia.cache_dia || 0);
              if (dia.ajustes) {
                dia.ajustes.forEach((aj: { tipo: string; valor: any; }) => {
                  if (aj.tipo === 'gasto_extra') totalDestaPromotora += Number(aj.valor);
                  else if (aj.tipo === 'desconto') totalDestaPromotora -= Number(aj.valor);
                });
              }
              const diaStr = new Date(dia.data_trabalho).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
              datasTrabalhadas.push(diaStr);
            });
          }

          totalPagoPromotoras += totalDestaPromotora;
          const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalDestaPromotora);

          return `- ${alocacao.promotora?.nome || 'Promotora'}: ${valorFormatado} (${datasTrabalhadas.join(', ')})`;
        }).join('\n');
      } else {
        textoPromotoras = "- Nenhuma promotora alocada.";
      }

      // --- Fornecedores ---
      let textoFornecedores = "";
      let totalPagoFornecedores = 0;

      if (evento.detalhesFornecedores && evento.detalhesFornecedores.length > 0) {
        // CORREÇÃO 2: Tipagem e Fallback de nomes
        textoFornecedores = evento.detalhesFornecedores.map((assoc: EventoFornecedor) => {
          const valor = Number(assoc.valor || 0);
          totalPagoFornecedores += valor;

          const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
          const dataRef = assoc.data_previsao_pagamento
            ? new Date(assoc.data_previsao_pagamento).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
            : 'S/D';

          // Tenta pegar nome_fantasia, se não existir, pega nome, se não, razao_social
          const f = assoc.fornecedor as FornecedorInterface;
          const nomeFornecedor = f?.nome;

          return `- ${nomeFornecedor}: ${valorFormatado} (Pag: ${dataRef})`;
        }).join('\n');
      } else {
        textoFornecedores = "- Nenhum fornecedor vinculado.";
      }

      // --- Totais ---
      const valorRecebido = Number(evento.valor || 0);
      const custosTotais = totalPagoPromotoras + totalPagoFornecedores;
      const lucroBruto = valorRecebido - custosTotais;

      // Taxa de 15% (apenas se houver lucro)
      const impostos = lucroBruto > 0 ? lucroBruto * 0.15 : 0;
      const lucroLiquido = lucroBruto - impostos;

      // Formatador de Moeda
      const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      const diasCount = 1;

      // 3. Montar Mensagem
      const mensagem =
        `*Evento ${evento.codigo} Finalizado - Relatório de Fechamento* 📊
Relatório do evento *${evento.codigo}* disponível.

📌 *Resumo:*
- Código: ${evento.codigo}
- Dias de evento: ${diasCount > 0 ? diasCount : 1}
- Valor Recebido: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorRecebido)}

👷‍♀️ *Promotoras:*
${textoPromotoras}

🚚 *Fornecedores:*
${textoFornecedores}

📉 *Fechamento:*
💰 *LUCRO BRUTO:* ${fmt(lucroBruto)}
🏛️ *IMPOSTOS/NF (15%):* -${fmt(impostos)}
✅ *LUCRO LÍQUIDO:* ${fmt(lucroLiquido)}`;

      // 4. Enviar
      //const destinatarios = ["5562984883324"];
      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.RELATORIO_FECHAMENTO);

      console.log(`[Notification] Enviando Relatório de Fechamento do evento ${evento.codigo}`);
      await this.whatsapp.sendText(destinatarios, mensagem);

    } catch (error: any) {
      console.error(`[Notification] Erro relatório fechamento: ${error.message}`);
      throw new Error(`Falha ao enviar relatório: ${error.message}`);
    }
  }

  async notificarRelatorioDiarioFinanceiro(lancamentos: LancamentoFinanceiro[]) {
    try {
      if (lancamentos.length === 0) {
        const msgVazia = "*Relatório Diário* ☀️\nBom dia! Nenhuma conta vence hoje.";
        await this.whatsapp.sendText(["5562984883324"], msgVazia);
        return;
      }

      const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
      const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      // Separar Receitas de Despesas para organizar a mensagem
      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);
      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);

      let textoReceber = "";
      let totalReceber = 0;
      if (aReceber.length > 0) {
        textoReceber = aReceber.map(l => {
          totalReceber += Number(l.valor);
          // Formato: 🟢 Receber - R$ 100,00 - Descrição
          return `🟢 Rec. - ${fmt(Number(l.valor))} - ${l.descricao}`;
        }).join('\n');
      }

      let textoPagar = "";
      let totalPagar = 0;
      if (aPagar.length > 0) {
        textoPagar = aPagar.map(l => {
          totalPagar += Number(l.valor);
          // Formato: 🔴 Pagar - R$ 100,00 - Descrição
          return `🔴 Pag. - ${fmt(Number(l.valor))} - ${l.descricao}`;
        }).join('\n');
      }

      // Monta a mensagem final
      let corpoMensagem = "";

      if (textoReceber) {
        corpoMensagem += `\n💰 *A RECEBER: ${fmt(totalReceber)}*\n${textoReceber}\n`;
      }

      if (textoPagar) {
        corpoMensagem += `\n💸 *A PAGAR: ${fmt(totalPagar)}*\n${textoPagar}\n`;
      }

      const mensagem =
        `*Relatório Diário* ☀️
Contas do dia: ${hoje}
${corpoMensagem}
Acesse o sistema para dar baixa.`;

      // Envio para Equipe (Pri e Júlia)
      //const destinatarios = ["5562984883324"]; // Ajuste para a lista real
      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_DIARIO);

      console.log(`[Notification] Enviando Relatório Financeiro Diário (${lancamentos.length} itens)`);
      await this.whatsapp.sendText(destinatarios, mensagem);

    } catch (error: any) {
      console.error(`[Notification] Erro relatório financeiro diário: ${error.message}`);
    }
  }

  async notificarRelatorioSemanalFinanceiro(lancamentos: LancamentoFinanceiro[], inicio: Date, fim: Date) {
    try {
      if (lancamentos.length === 0) {
        const msgVazia = "*Previsão Semanal* 🗓️\nBoa noite! Nenhuma conta prevista para esta semana.";
        await this.whatsapp.sendText(["5562984883324"], msgVazia);
        return;
      }

      // Formata range de datas para o título (ex: 25/11 a 01/12)
      const fmtData = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' });
      const periodo = `${fmtData(inicio)} a ${fmtData(fim)}`;

      const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      // Separar Receitas de Despesas
      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);
      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);

      let textoReceber = "";
      let totalReceber = 0;
      if (aReceber.length > 0) {
        textoReceber = aReceber.map(l => {
          totalReceber += Number(l.valor);
          const dataVenc = l.data_vencimento ? fmtData(new Date(l.data_vencimento)) : 'S/D';
          // Formato: 🟢 R$ 100,00 - Descrição - 25/11
          return `🟢 ${fmtValor(Number(l.valor))} - ${l.descricao} - ${dataVenc}`;
        }).join('\n');
      }

      let textoPagar = "";
      let totalPagar = 0;
      if (aPagar.length > 0) {
        textoPagar = aPagar.map(l => {
          totalPagar += Number(l.valor);
          const dataVenc = l.data_vencimento ? fmtData(new Date(l.data_vencimento)) : 'S/D';
          // Formato: 🔴 R$ 100,00 - Descrição - 25/11
          return `🔴 ${fmtValor(Number(l.valor))} - ${l.descricao} - ${dataVenc}`;
        }).join('\n');
      }

      // Monta a mensagem
      let corpoMensagem = "";

      if (textoReceber) {
        corpoMensagem += `\n💰 *A RECEBER: ${fmtValor(totalReceber)}*\n${textoReceber}\n`;
      }

      if (textoPagar) {
        corpoMensagem += `\n💸 *A PAGAR: ${fmtValor(totalPagar)}*\n${textoPagar}\n`;
      }

      const mensagem =
        `*Previsão Semanal* 🗓️
Previsão da semana (${periodo}):

${corpoMensagem}
Acesse o sistema para detalhes.`;

      // Envio para Equipe
      //const destinatarios = ["5562984883324"];
      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_SEMANAL);

      console.log(`[Notification] Enviando Relatório Semanal (${lancamentos.length} itens)`);
      await this.whatsapp.sendText(destinatarios, mensagem);

    } catch (error: any) {
      console.error(`[Notification] Erro relatório semanal: ${error.message}`);
    }
  }

  async notificarContasVencidas(lancamentos: LancamentoFinanceiro[]) {
        try {
            if (lancamentos.length === 0) return;

            const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
            const fmtData = (d: string | Date) => {
                if (!d) return 'S/D';
                // Ajuste de fuso para exibir a data correta
                return new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
            };

            // Mapeia os lançamentos para o formato solicitado
            const listaVencidos = lancamentos.map(l => {
                // Define o Tipo (Rec/Pag)
                const tipo = l.tipo === LancamentoTipoEnum.Receber ? 'Receber' : 'Pagar';
                const icone = l.tipo === LancamentoTipoEnum.Receber ? '🔵' : '🔴';
                
                // Descobre o nome da entidade (Polimorfismo manual)
                let nomeEntidade = 'Outros';
                
                // O Sequelize traz os objetos populados se fizermos o include correto
                if (l.cliente) nomeEntidade = l.cliente.nome_fantasia;
                else if (l.fornecedor) nomeEntidade = l.fornecedor.nome;
                else if (l.promotora) nomeEntidade = l.promotora.nome;
                else if (l.descricao) nomeEntidade = l.descricao; // Fallback se não tiver entidade vinculada

                // Formato: [Tipo] – R$ [valor] – [Cliente/Fornecedor] – [data]
                return `${icone} [${tipo}] – ${fmtValor(Number(l.valor))} – ${nomeEntidade} – ${fmtData(l.data_vencimento!)}`;
            }).join('\n');

            const mensagem = 
`*8. Contas Vencidas* ⚠️
Atenção: existem contas vencidas!

${listaVencidos}

Acesse o sistema para regularizar.`;

            // Envio para Equipe
            //const destinatarios = ["5562984883324"];
            const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.CONTAS_VENCIDAS);

            console.log(`[Notification] Enviando alerta de ${lancamentos.length} contas vencidas.`);
            await this.whatsapp.sendText(destinatarios, mensagem);

        } catch (error: any) {
            console.error(`[Notification] Erro contas vencidas: ${error.message}`);
        }
    }
}

export default new NotificationService();