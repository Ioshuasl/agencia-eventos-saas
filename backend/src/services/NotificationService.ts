import { Transaction, Op } from 'sequelize';
import {
  Evento, Cliente, TipoEvento, ItemEvento, Endereco, Promotora,
  EventoPromotora, DiaTrabalhoPromotora, RegistroPonto, AjusteDiaria,
  EventoFornecedor, Fornecedor, LancamentoFinanceiro, Usuario,
  Uniforme,
} from '../models';
import { EvolutionService } from './EvolutionService';
import pdfService from './PdfService';
import fs from 'fs';
import fsPromises from 'fs/promises';
import path from 'path';
import { TipoRegistroEnum } from '../enum/TipoRegistroEnum';
import { FornecedorInterface } from '../interfaces/Fornecedor/FornecedorInterface';
import { LancamentoTipoEnum } from '../enum/LancamentoTipoEnum';
import { TipoNotificacaoEnum } from '../enum/TipoNotificacaoEnum';
import InstanciaWhatsapp from '../models/Whatsapp/InstanciaWhatsappModels';
import { AjusteDiariaTipoEnum } from '../enum/AjusteDiariaTipoEnum';


class NotificationService {
  private whatsapp: EvolutionService;
  private baseUrlFrontend: string;
  private tempDir: string;

  constructor() {
    this.whatsapp = new EvolutionService();
    this.baseUrlFrontend = 'https://projeto-oppus-app.lwcbm0.easypanel.host/promotora/login';

    this.tempDir = path.resolve(process.cwd(), 'temp');

    try {
      if (!fs.existsSync(this.tempDir)) {
        console.log(`[NotificationService] Pasta 'temp' não encontrada. Criando em: ${this.tempDir}`);
        fs.mkdirSync(this.tempDir, { recursive: true });
      }
    } catch (error) {
      console.error(`[NotificationService] ERRO CRÍTICO ao criar pasta temp:`, error);
    }
  }

  /**
   * Resolve dinamicamente qual instância do WhatsApp deve ser usada.
   * RETORNA NULL se nenhuma instância estiver configurada para este tipo.
   * Isso permite o funcionamento do botão "Desativar" no frontend.
   */
  private async resolverInstancia(tipo: TipoNotificacaoEnum): Promise<string | null> {
    try {
      // 1. Busca instância que contenha este tipo de notificação no array JSONB
      // Verifica também se a instância está marcada como 'ativa'
      const instancia = await InstanciaWhatsapp.findOne({
        where: {
          ativa: true,
          funcoes_vinculadas: {
            [Op.contains]: [tipo]
          }
        }
      });

      if (instancia) {
        return instancia.nome_api;
      }

      // 2. SEM FALLBACK: Se não houver instância vinculada explicitamente,
      // consideramos que a notificação está DESABILITADA.
      return null;

    } catch (error) {
      console.error(`[Notification] Erro ao resolver instância para ${tipo}:`, error);
      return null;
    }
  }

  private async buscarDestinatarios(tipo: TipoNotificacaoEnum): Promise<string[]> {
    try {
      const usuarios = await Usuario.findAll({
        where: {
          [`configuracao_notificacoes.${tipo}`]: true,
          numero_telefone: { [Op.ne]: null }
        },
        attributes: ['numero_telefone']
      });

      return usuarios
        .map(u => u.numero_telefone)
        .filter((t): t is string => !!t);

    } catch (error) {
      console.error(`[Notification] Erro ao buscar destinatários para ${tipo}:`, error);
      return [];
    }
  }

  async notificarOrcamentoAprovado(eventoId: number) {
    let pdfPath = '';

    try {
      // 1. Verifica se está habilitado (Tem instância vinculada?)
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.ORCAMENTO_APROVADO);

      if (!nomeInstancia) {
        // Log opcional para debug, se quiser saber que foi ignorado
        // console.log(`[Notification] 'Orçamento Aprovado' ignorado (Desabilitado).`);
        return;
      }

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
Cliente: ${evento.cliente?.nome_fantasia}
Evento: ${evento.codigo} – ${evento.tipo_evento?.nome}
Datas: ${dataFormatada}
Inclusos:
${listaItens}

📄 *Segue em anexo o PDF oficial do orçamento.*`;

      const fileName = `orcamento_${evento.codigo}_${Date.now()}.pdf`;
      pdfPath = path.join(this.tempDir, fileName);

      console.log(`[Notification] Gerando PDF em: ${pdfPath}`);
      await pdfService.gerarPdfOrcamento(evento.toJSON(), pdfPath);

      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.ORCAMENTO_APROVADO);

      // Envia usando a instância resolvida
      await this.whatsapp.sendText(nomeInstancia, destinatarios, mensagem);

      await this.whatsapp.sendLocalFile(
        nomeInstancia,
        destinatarios,
        pdfPath,
        "application/pdf",
        fileName,
        mensagem
      );

      console.log(`[Notification] Notificação enviada via ${nomeInstancia}.`);

    } catch (error: any) {
      console.error("[Notification] Erro no fluxo de notificação:", error);
    } finally {
      if (pdfPath) {
        try {
          await fsPromises.unlink(pdfPath);
        } catch (unlinkError) { }
      }
    }
  }

  async notificarPromotoraPreSelecionada(
    eventoId: number,
    promotoraId: number,
    options?: { transaction?: Transaction }
  ) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA);
      if (!nomeInstancia) return;

      const alocacao = await EventoPromotora.findOne({
        where: { evento_id: eventoId, promotora_id: promotoraId },
        include: [
          {
            model: Evento,
            as: 'evento',
            attributes: ['codigo', 'data_inicio'],
            include: [
              { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] },
              { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] }
            ]
          },
          { model: Promotora, as: 'promotora', attributes: ['nome', 'telefone'] },
          { model: Uniforme, as: 'uniforme' },
          {
            model: DiaTrabalhoPromotora,
            as: 'diarias',
            // Buscando os novos campos
            attributes: ['data_trabalho', 'cache_dia', 'horario_inicio_previsto', 'horario_fim_previsto'],
            order: [['data_trabalho', 'ASC']]
          }
        ],
        transaction: options?.transaction
      });

      if (!alocacao || !alocacao.evento || !alocacao.promotora) return;

      const { promotora, evento, uniforme, diarias } = alocacao;

      let textoUniforme = "*👗 Uniforme:* Não definido ou próprio";
      if (uniforme) {
        textoUniforme = `*👗 Uniforme:* ${uniforme.nome}\n` +
          (uniforme.parte_superior ? `   - Superior: ${uniforme.parte_superior}\n` : '') +
          (uniforme.parte_inferior ? `   - Inferior: ${uniforme.parte_inferior}\n` : '') +
          (uniforme.calcados ? `   - Calçados: ${uniforme.calcados}\n` : '') +
          (uniforme.beleza_acessorios ? `   - Beleza/Acessórios: ${uniforme.beleza_acessorios}` : '');
      }

      let listaDatas = "Datas a definir";
      if (diarias && diarias.length > 0) {
        listaDatas = diarias.map(dia => {
          const dataObj = new Date(dia.data_trabalho);
          const diaFormatado = dataObj.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
          const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(dia.cache_dia));

          // Formata hora "08:00:00" -> "08:00"
          const inicio = String(dia.horario_inicio_previsto).substring(0, 5);
          const fim = String(dia.horario_fim_previsto).substring(0, 5);

          return `• ${diaFormatado} (${inicio} - ${fim}): ${valorFormatado}`;
        }).join('\n');
      }

      const linkConfirmacao = this.baseUrlFrontend;

      const mensagem =
        `Olá ${promotora.nome}, você foi pré-selecionada!

🎭 *Evento:* ${evento.cliente?.nome_fantasia} – ${evento.tipo_evento?.nome}
📅 *Cronograma:*
${listaDatas}

${textoUniforme}

👇 *Acesse o link para confirmar sua presença:*
${linkConfirmacao}`;

      console.log(`[Notification] Enviando convite para Promotora ${promotora.nome} via ${nomeInstancia}`);
      await this.whatsapp.sendText(nomeInstancia, promotora.telefone, mensagem);

      if (uniforme?.foto_url) {
        await this.whatsapp.sendMedia(nomeInstancia, promotora.telefone, {
          mediatype: "image",
          mimetype: "image/jpeg",
          media: uniforme.foto_url,
          caption: "Foto do uniforme."
        });
      }

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar promotora ${promotoraId}:`, error.message);
    }
  }

  async notificarAlteracaoEscalaPromotora(
    eventoId: number,
    promotoraId: number,
    options?: { transaction?: Transaction }
  ) {
    try {
      // Usa a mesma instância configurada para "Pré Seleção" ou cria uma nova regra no banco se preferir
      // Por enquanto, vamos usar a mesma lógica de instância da pré-seleção ou definir uma nova se você criar no banco
      let nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.ESCALA_ALTERADA);

      // Fallback: Se não tiver instância configurada especificamente para alteração, tenta usar a de pré-seleção
      if (!nomeInstancia) {
        nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA);
      }

      if (!nomeInstancia) return;

      // Busca os dados ATUALIZADOS do banco
      const alocacao = await EventoPromotora.findOne({
        where: { evento_id: eventoId, promotora_id: promotoraId },
        include: [
          {
            model: Evento,
            as: 'evento',
            attributes: ['codigo'],
            include: [
              { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] },
              { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] }
            ]
          },
          { model: Promotora, as: 'promotora', attributes: ['nome', 'telefone'] },
          { model: Uniforme, as: 'uniforme' },
          {
            model: DiaTrabalhoPromotora,
            as: 'diarias',
            attributes: ['data_trabalho', 'horario_inicio_previsto', 'horario_fim_previsto'],
            order: [['data_trabalho', 'ASC']]
          }
        ],
        transaction: options?.transaction
      });

      if (!alocacao || !alocacao.evento || !alocacao.promotora) return;

      const { evento, promotora, uniforme, diarias } = alocacao;

      let textoUniforme = "*👗 Uniforme:* Não definido ou próprio";
      if (uniforme) {
        textoUniforme = `*👗 Uniforme:* ${uniforme.nome}\n` +
          (uniforme.parte_superior ? `   - Superior: ${uniforme.parte_superior}\n` : '') +
          (uniforme.parte_inferior ? `   - Inferior: ${uniforme.parte_inferior}\n` : '') +
          (uniforme.calcados ? `   - Calçados: ${uniforme.calcados}\n` : '') +
          (uniforme.beleza_acessorios ? `   - Beleza/Acessórios: ${uniforme.beleza_acessorios}` : '');
      }

      let listaDatas = "Escala removida ou indefinida.";
      if (diarias && diarias.length > 0) {
        listaDatas = diarias.map(dia => {
          const dataObj = new Date(dia.data_trabalho);
          const diaFormatado = dataObj.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
          const inicio = String(dia.horario_inicio_previsto || '00:00').substring(0, 5);
          const fim = String(dia.horario_fim_previsto || '00:00').substring(0, 5);

          return `• ${diaFormatado}: ${inicio} às ${fim}`;
        }).join('\n');
      }

      const linkAcesso = this.baseUrlFrontend;

      const mensagem =
        `⚠️ *ATENÇÃO: ALTERAÇÃO DE ESCALA* ⚠️
        
Olá ${promotora.nome}, houve uma mudança na sua agenda para o evento:

🎭 *Evento:* ${evento.cliente?.nome_fantasia} – ${evento.tipo_evento?.nome}

📅 *NOVA ESCALA ATUALIZADA:*
${listaDatas}

${textoUniforme}

Por favor, verifique no app para garantir que está ciente dos novos horários.
${linkAcesso}`;

      console.log(`[Notification] Enviando aviso de alteração para ${promotora.nome}`);
      await this.whatsapp.sendText(nomeInstancia, promotora.telefone, mensagem);

      if (uniforme?.foto_url) {
        await this.whatsapp.sendMedia(nomeInstancia, promotora.telefone, {
          mediatype: "image",
          mimetype: "image/jpeg",
          media: uniforme.foto_url,
          caption: "Foto do uniforme."
        });
      }

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar alteração para promotora ${promotoraId}:`, error.message);
    }
  }

  async notificarResumoAmanhaEquipe(eventos: Evento[]) {
    if (eventos.length === 0) return;

    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE);
      if (!nomeInstancia) return;

      const listaEventos = eventos.map(ev => {
        const hora = new Date(ev.data_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
        return `• ${ev.cliente?.nome_fantasia} – ${ev.tipo_evento?.nome} – ${hora}`;
      }).join('\n');

      const mensagem =
        `*3. Eventos de Amanhã* 📅
Equipe, segue o resumo:

${listaEventos}`;

      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE);

      if (destinatarios.length > 0) {
        console.log(`[Notification] Enviando resumo de amanhã via ${nomeInstancia}`);
        await this.whatsapp.sendText(nomeInstancia, destinatarios, mensagem);
      }
    } catch (error: any) {
      console.error(`[Notification] Erro ao enviar resumo equipe: ${error.message}`);
    }
  }

  async notificarLembretePromotoraAmanha(evento: Evento, promotora: Promotora, diaria: DiaTrabalhoPromotora) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE);
      if (!nomeInstancia) return;

      // Link para confirmar o evento
      const linkConfirmacao = `https://projeto-oppus-app.lwcbm0.easypanel.host/promotora/eventos/${evento.id}`;

      // Formata horas do planejamento
      const inicio = String(diaria.horario_inicio_previsto).substring(0, 5);
      const fim = String(diaria.horario_fim_previsto).substring(0, 5);

      const mensagem =
        `*Lembrete de Escala* ⏰
Olá ${promotora.nome}, lembrete para amanhã:

Evento: *${evento.cliente?.nome_fantasia}* – ${evento.tipo_evento?.nome}
Seu Turno: *${inicio} às ${fim}*

Acesse o app para bater o ponto: 👇
${linkConfirmacao}`;

      await this.whatsapp.sendText(nomeInstancia, promotora.telefone, mensagem);
    } catch (error: any) {
      console.error(`[Notification] Erro ao lembrar promotora ${promotora.nome}: ${error.message}`);
    }
  }

  async notificarContagemRegressiva(
    evento: Evento,
    promotora: Promotora,
    tipo: '6h' | '1h' | 'agora',
    horaInicio: string
  ) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.LEMBRETE_CONTAGEM_REGRESSIVA);
      if (!nomeInstancia) return;

      const destinatariosEquipe = await this.buscarDestinatarios(TipoNotificacaoEnum.LEMBRETE_CONTAGEM_REGRESSIVA);
      const horaFormatada = horaInicio.substring(0, 5); // Garante formato HH:mm
      const nomeEventoStr = `*${evento.cliente?.nome_fantasia}* – ${evento.tipo_evento?.nome}`;

      let tempoStr = "";
      if (tipo === '6h') tempoStr = "6 horas";
      else if (tipo === '1h') tempoStr = "1 hora";
      else tempoStr = "agora";

      // --- MENSAGEM PARA A EQUIPE (ADMINISTRATIVO) ---
      // Ex: "A promotora Maria vai começar a diaria do evento Cliente X em 1h (às 08:00)"
      const mensagemEquipe =
        `⏰ *Aviso de Início*: A promotora *${promotora.nome}* vai começar a diária do evento ${nomeEventoStr} em ${tempoStr === 'agora' ? 'instantes' : tempoStr} (às ${horaFormatada}).`;

      // --- MENSAGEM PARA A PROMOTORA ---
      const mensagemPromotora = tipo === 'agora'
        ? `🔴 Olá *${promotora.nome}*, o seu turno no evento ${nomeEventoStr} começa agora! Bom trabalho!`
        : `⏰ Olá *${promotora.nome}*, lembrete: seu turno no evento ${nomeEventoStr} começa em ${tempoStr} (às ${horaFormatada}). Prepare-se!`;

      // 1. Envia para a equipe
      if (destinatariosEquipe.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosEquipe, mensagemEquipe);
      }

      // 2. Envia para a promotora individualmente
      if (promotora.telefone) {
        await this.whatsapp.sendText(nomeInstancia, promotora.telefone, mensagemPromotora);
      }

    } catch (error: any) {
      console.error(`[Notification] Erro no lembrete ${tipo} para ${promotora.nome}: ${error.message}`);
    }
  }

  async notificarRegistroPonto(registroId: number, options?: { transaction?: Transaction }) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.REGISTRO_PONTO);
      if (!nomeInstancia) return;

      const registro = await RegistroPonto.findByPk(registroId, {
        include: [
          {
            model: Evento,
            as: 'evento',
            attributes: ['id'],
            include: [
              { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
              { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }
            ]
          },
          { model: Promotora, as: 'promotora', attributes: ['nome'] },
          { model: Evento, as: 'evento', attributes: ['codigo'] }
        ],
        transaction: options?.transaction
      });

      if (!registro || !registro.promotora || !registro.evento) return;

      const hora = new Date(registro.hora_registro).toLocaleTimeString('pt-BR', {
        hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo'
      });

      let acaoDescricao = "";
      let titulo = "";

      switch (registro.tipo_registro) {
        case TipoRegistroEnum.Entrada:
          titulo = "Check-in Realizado ✅"; acaoDescricao = "iniciou o evento"; break;
        case TipoRegistroEnum.Saida:
          titulo = "Check-out Realizado 🏁"; acaoDescricao = "finalizou o evento"; break;
        case TipoRegistroEnum.InicioIntervalo:
          titulo = "Pausa Iniciada ⏸️"; acaoDescricao = "saiu para intervalo no evento"; break;
        case TipoRegistroEnum.FimIntervalo:
          titulo = "Retorno de Pausa ▶️"; acaoDescricao = "retornou do intervalo no evento"; break;
        default:
          titulo = "Registro de Ponto 📍"; acaoDescricao = "registrou ponto no evento";
      }

      const mensagem =
        `*${titulo}*
Promotora *${registro.promotora.nome}* ${acaoDescricao} ${registro.evento.cliente?.nome_fantasia}* – ${registro.evento.tipo_evento?.nome}.
Registro realizado às *${hora}*.`;

      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.REGISTRO_PONTO);

      console.log(`[Notification] Enviando alerta de ponto via ${nomeInstancia}`);
      await this.whatsapp.sendText(nomeInstancia, destinatarios, mensagem);

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar ponto: ${error.message}`);
    }
  }

  async notificarRelatorioFinalizacao(eventoId: number, options?: { transaction?: Transaction }) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.RELATORIO_FECHAMENTO);
      if (!nomeInstancia) return;

      const evento = await Evento.findByPk(eventoId, {
        include: [
          { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
          { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] },
          { model: EventoPromotora, as: 'detalhesPromotoras', include: [{ model: Promotora, as: 'promotora' }, { model: DiaTrabalhoPromotora, as: 'diarias', include: [{ model: AjusteDiaria, as: 'ajustes' }] }] },
          { model: EventoFornecedor, as: 'detalhesFornecedores', include: [{ model: Fornecedor, as: 'fornecedor' }] }
        ],
        transaction: options?.transaction
      });

      if (!evento) return;

      // Cálculos mantidos (simplificados visualmente aqui, mas funcionais)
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
      } else { textoPromotoras = "- Nenhuma promotora alocada."; }

      // --- Fornecedores ---
      let textoFornecedores = "";
      let totalPagoFornecedores = 0;
      if (evento.detalhesFornecedores && evento.detalhesFornecedores.length > 0) {
        textoFornecedores = evento.detalhesFornecedores.map((assoc: EventoFornecedor) => {
          const valor = Number(assoc.valor || 0);
          totalPagoFornecedores += valor;
          const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
          const f = assoc.fornecedor as FornecedorInterface;
          return `- ${f?.nome}: ${valorFormatado}`;
        }).join('\n');
      } else { textoFornecedores = "- Nenhum fornecedor vinculado."; }

      const valorRecebido = Number(evento.valor || 0);
      const custosTotais = totalPagoPromotoras + totalPagoFornecedores;
      const lucroBruto = valorRecebido - custosTotais;
      const impostos = lucroBruto > 0 ? lucroBruto * 0.15 : 0;
      const lucroLiquido = lucroBruto - impostos;
      const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      const mensagem =
        `*Evento *${evento.cliente?.nome_fantasia}* – ${evento.tipo_evento?.nome} Finalizado - Relatório de Fechamento* 📊
Relatório do evento *${evento.cliente?.nome_fantasia}* – ${evento.tipo_evento?.nome}* disponível.

📌 *Resumo:*
- Evento: *${evento.cliente?.nome_fantasia}* – ${evento.tipo_evento?.nome}
- Valor Recebido: ${fmt(valorRecebido)}

👷‍♀️ *Promotoras:*
${textoPromotoras}

🚚 *Fornecedores:*
${textoFornecedores}

📉 *Fechamento:*
💰 *LUCRO BRUTO:* ${fmt(lucroBruto)}
🏛️ *IMPOSTOS/NF (15%):* -${fmt(impostos)}
✅ *LUCRO LÍQUIDO:* ${fmt(lucroLiquido)}`;

      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.RELATORIO_FECHAMENTO);
      await this.whatsapp.sendText(nomeInstancia, destinatarios, mensagem);

    } catch (error: any) {
      console.error(`[Notification] Erro relatório fechamento: ${error.message}`);
    }
  }

  async notificarRelatorioDiarioFinanceiro(lancamentos: LancamentoFinanceiro[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (!nomeInstancia) return;

      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_DIARIO);

      if (lancamentos.length === 0) {
        const msgVazia = "*Relatório Diário* ☀️\nBom dia! Nenhuma conta vence hoje.";
        await this.whatsapp.sendText(nomeInstancia, destinatarios, msgVazia);
        return;
      }

      const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
      const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);
      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);

      let textoReceber = "";
      let totalReceber = 0;
      if (aReceber.length > 0) {
        textoReceber = aReceber.map(l => {
          totalReceber += Number(l.valor);
          return `🟢 Rec. - ${fmt(Number(l.valor))} - ${l.descricao}`;
        }).join('\n');
      }

      let textoPagar = "";
      let totalPagar = 0;
      if (aPagar.length > 0) {
        textoPagar = aPagar.map(l => {
          totalPagar += Number(l.valor);
          return `🔴 Pag. - ${fmt(Number(l.valor))} - ${l.descricao}`;
        }).join('\n');
      }

      let corpoMensagem = "";
      if (textoReceber) corpoMensagem += `\n💰 *A RECEBER: ${fmt(totalReceber)}*\n${textoReceber}\n`;
      if (textoPagar) corpoMensagem += `\n💸 *A PAGAR: ${fmt(totalPagar)}*\n${textoPagar}\n`;

      const mensagem =
        `*Relatório Diário* ☀️
Contas do dia: ${hoje}
${corpoMensagem}
Acesse o sistema para dar baixa.`;

      await this.whatsapp.sendText(nomeInstancia, destinatarios, mensagem);

    } catch (error: any) {
      console.error(`[Notification] Erro relatório financeiro diário: ${error.message}`);
    }
  }

  async notificarRelatorioSemanalFinanceiro(lancamentos: LancamentoFinanceiro[], inicio: Date, fim: Date) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.FINANCEIRO_SEMANAL);
      if (!nomeInstancia) return;

      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_SEMANAL);

      if (lancamentos.length === 0) {
        const msgVazia = "*Previsão Semanal* 🗓️\nBoa noite! Nenhuma conta prevista para esta semana.";
        await this.whatsapp.sendText(nomeInstancia, destinatarios, msgVazia);
        return;
      }

      const fmtData = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' });
      const periodo = `${fmtData(inicio)} a ${fmtData(fim)}`;
      const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);
      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);

      let textoReceber = ""; let totalReceber = 0;
      if (aReceber.length > 0) {
        textoReceber = aReceber.map(l => {
          totalReceber += Number(l.valor);
          const dataVenc = l.data_vencimento ? fmtData(new Date(l.data_vencimento)) : 'S/D';
          return `🟢 ${fmtValor(Number(l.valor))} - ${l.descricao} - ${dataVenc}`;
        }).join('\n');
      }

      let textoPagar = ""; let totalPagar = 0;
      if (aPagar.length > 0) {
        textoPagar = aPagar.map(l => {
          totalPagar += Number(l.valor);
          const dataVenc = l.data_vencimento ? fmtData(new Date(l.data_vencimento)) : 'S/D';
          return `🔴 ${fmtValor(Number(l.valor))} - ${l.descricao} - ${dataVenc}`;
        }).join('\n');
      }

      let corpoMensagem = "";
      if (textoReceber) corpoMensagem += `\n💰 *A RECEBER: ${fmtValor(totalReceber)}*\n${textoReceber}\n`;
      if (textoPagar) corpoMensagem += `\n💸 *A PAGAR: ${fmtValor(totalPagar)}*\n${textoPagar}\n`;

      const mensagem =
        `*Previsão Semanal* 🗓️
Previsão da semana (${periodo}):

${corpoMensagem}
Acesse o sistema para detalhes.`;

      await this.whatsapp.sendText(nomeInstancia, destinatarios, mensagem);

    } catch (error: any) {
      console.error(`[Notification] Erro relatório semanal: ${error.message}`);
    }
  }

  async notificarContasVencidas(lancamentos: LancamentoFinanceiro[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.CONTAS_VENCIDAS);
      if (!nomeInstancia) return;

      if (lancamentos.length === 0) return;

      const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
      const fmtData = (d: string | Date) => {
        if (!d) return 'S/D';
        return new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
      };

      const listaVencidos = lancamentos.map(l => {
        const tipo = l.tipo === LancamentoTipoEnum.Receber ? 'Receber' : 'Pagar';
        const icone = l.tipo === LancamentoTipoEnum.Receber ? '🔵' : '🔴';

        let nomeEntidade = 'Outros';
        if (l.cliente) nomeEntidade = l.cliente.nome_fantasia;
        else if (l.fornecedor) nomeEntidade = l.fornecedor.nome;
        else if (l.promotora) nomeEntidade = l.promotora.nome;
        else if (l.descricao) nomeEntidade = l.descricao;

        return `${icone} [${tipo}] – ${fmtValor(Number(l.valor))} – ${nomeEntidade} – ${fmtData(l.data_vencimento!)}`;
      }).join('\n');

      const mensagem =
        `*8. Contas Vencidas* ⚠️
Atenção: existem contas vencidas!

${listaVencidos}

Acesse o sistema para regularizar.`;

      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.CONTAS_VENCIDAS);
      await this.whatsapp.sendText(nomeInstancia, destinatarios, mensagem);

    } catch (error: any) {
      console.error(`[Notification] Erro contas vencidas: ${error.message}`);
    }
  }

  async notificarNovoAjusteDiaria(ajusteId: number) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.AJUSTE_DIARIA);
      if (!nomeInstancia) return;

      const ajuste = await AjusteDiaria.findByPk(ajusteId, {
        include: [
          {
            model: DiaTrabalhoPromotora,
            as: 'dia_trabalho',
            include: [{
              model: EventoPromotora,
              as: 'alocacao',
              include: [
                { model: Promotora, as: 'promotora', attributes: ['nome'] },
                {
                  model: Evento,
                  as: 'evento',
                  include: [
                    { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
                    { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }
                  ]
                }
              ]
            }]
          }
        ]
      });

      if (!ajuste || !(ajuste as any).dia_trabalho?.alocacao) return;

      const { promotora, evento } = (ajuste as any).dia_trabalho.alocacao;
      const tipoFormatado = ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? '💰 GASTO EXTRA' : '📉 DESCONTO';
      const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(ajuste.valor));

      const mensagem =
        `*Novo Ajuste de Diária* 📝
      
👤 *Promotora:* ${promotora.nome}
🎭 *Evento:* ${evento.cliente?.nome_fantasia} – ${evento.tipo_evento?.nome}
📌 *Tipo:* ${tipoFormatado}
💵 *Valor:* ${valorFormatado}
📝 *Descrição:* ${ajuste.descricao}

${ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? '📄 *Comprovante segue abaixo.*' : ''}`;

      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);

      if (destinatarios.length > 0) {
        // 1. Envia o texto descritivo
        await this.whatsapp.sendText(nomeInstancia, destinatarios, mensagem);

        // 2. Se for gasto extra e tiver comprovante, envia a mídia
        if (ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA && ajuste.comprovante_url) {
          await this.whatsapp.sendMedia(nomeInstancia, destinatarios, {
            mediatype: "image",
            mimetype: "image/jpeg",
            media: ajuste.comprovante_url,
            caption: `Comprovante: ${ajuste.descricao} (${promotora.nome})`
          });
        }
      }

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar ajuste ${ajusteId}: ${error.message}`);
    }
  }

  async notificarFotosEnviadas(eventoId: number, promotoraId: number, fotoUrls: string[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS);
      if (!nomeInstancia) return;

      // Busca os dados do Evento e da Promotora para a mensagem
      const evento = await Evento.findByPk(eventoId, {
        include: [
          { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
          { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }
        ]
      });

      const promotora = await Promotora.findByPk(promotoraId, { attributes: ['nome'] });

      if (!evento || !promotora) return;

      const mensagem =
        `📸 *Novas Fotos do Evento*
      
👤 *Promotora:* ${promotora.nome}
🎭 *Evento:* ${evento.cliente?.nome_fantasia} – ${evento.tipo_evento?.nome}
🖼️ *Quantidade:* ${fotoUrls.length} foto(s) enviada(s).

*As fotos seguem abaixo:*`;

      const destinatarios = await this.buscarDestinatarios(TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS);

      if (destinatarios.length > 0) {
        // 1. Envia o texto de aviso
        await this.whatsapp.sendText(nomeInstancia, destinatarios, mensagem);

        // 2. Envia cada foto individualmente
        for (const url of fotoUrls) {
          await this.whatsapp.sendMedia(nomeInstancia, destinatarios, {
            mediatype: "image",
            mimetype: "image/jpeg",
            media: url,
            caption: `Foto do evento: ${evento.cliente?.nome_fantasia}`
          });
        }
      }

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar fotos do evento ${eventoId}: ${error.message}`);
    }
  }
}

export default new NotificationService();