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
import GrupoWhatsapp from '../models/Whatsapp/GrupoWhatsappModels';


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

  // --- HELPER METHODS ---

  /**
   * Remove espaços extras do início, fim e duplicados no meio.
   * Ex: "  Maria   Clara  " -> "Maria Clara"
   */
  private sanitizar(texto: string | undefined | null): string {
    if (!texto) return '';
    return texto.trim().replace(/\s+/g, ' ');
  }

  /**
   * Corrige formatação de negrito do WhatsApp que tenha ficado com espaços.
   * Ex: "* Texto *" -> "*Texto*"
   */
  private corrigirFormatacaoWhatsapp(mensagem: string): string {
    if (!mensagem) return '';
    // Regex: Procura asterisco, seguido de espaço(s), conteúdo, espaço(s), asterisco.
    // Substitui por *conteudo* (sem espaços).
    return mensagem.replace(/\*\s+([^*]+?)\s+\*/g, '*$1*');
  }

  // ----------------------

  private async resolverInstancia(tipo: TipoNotificacaoEnum): Promise<string | null> {
    try {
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

  private async buscarGruposDestinatarios(tipo: TipoNotificacaoEnum): Promise<string[]> {
    try {
      const grupos = await GrupoWhatsapp.findAll({
        where: {
          ativo: true,
          tipos_notificacao: {
            [Op.contains]: [tipo] // Busca grupos que tenham esse ENUM no array JSONB
          }
        },
        attributes: ['jid']
      });

      return grupos.map(g => g.jid);
    } catch (error) {
      console.error(`[Notification] Erro ao buscar grupos para ${tipo}:`, error);
      return [];
    }
  }

  async notificarOrcamentoAprovado(eventoId: number) {
    let pdfPath = '';

    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.ORCAMENTO_APROVADO);

      if (!nomeInstancia) {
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

      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      const mensagem =
        `*Orçamento aprovado*
*Evento:* ${clienteNome} – ${tipoEventoNome}

📄 PDF do Orçamento da ação:`;

      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

      const fileName = `Orçamento ${clienteNome}.pdf`;
      console.log(`[Notification] Gerando PDF para aprovação (Buffer)...`);
      const pdfBuffer = await pdfService.gerarPdfOrcamento(evento.toJSON());

      // 2. Converte para Base64 string
      const pdfBase64 = pdfBuffer.toString('base64');

      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.ORCAMENTO_APROVADO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        await this.whatsapp.sendMedia(nomeInstancia, destinatariosUsers, {
          mediatype: "document",
          mimetype: "application/pdf",
          media: pdfBase64,
          fileName: fileName
        });
      }

      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.ORCAMENTO_APROVADO);

      if (destinatariosGrupos.length > 0) {
        console.log(`[Notification] Enviando orçamento para ${destinatariosGrupos.length} grupos.`);

        // Envia Texto para os Grupos
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);

        // Envia PDF para os Grupos (usando o novo método sendMediaGroup)
        await this.whatsapp.sendMediaGroup(
          nomeInstancia,
          destinatariosGrupos,
          {
            mediatype: "document",
            mimetype: "application/pdf",
            media: pdfBase64,
            fileName: fileName
          }
        );
      }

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
      if (!nomeInstancia) {
        console.error(`[DEBUG] Nenhuma instância encontrada para ${TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA}`);
        return;
      }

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
            attributes: ['data_trabalho', 'cache_dia', 'horario_inicio_previsto', 'horario_fim_previsto'],
            order: [['data_trabalho', 'ASC']]
          }
        ],
        transaction: options?.transaction
      });

      if (!alocacao || !alocacao.evento || !alocacao.promotora) return;

      const { promotora, evento, uniforme, diarias } = alocacao;

      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      // --- Lógica Dinâmica do Uniforme ---
      let textoUniforme = "";
      if (uniforme) {
        const partes = [];
        if (uniforme.parte_superior) partes.push(`Superior: ${uniforme.parte_superior}`);
        if (uniforme.parte_inferior) partes.push(`Inferior: ${uniforme.parte_inferior}`);
        if (uniforme.calcados) partes.push(`Calçados: ${uniforme.calcados}`);
        if (uniforme.beleza_acessorios) partes.push(`Acessórios: ${uniforme.beleza_acessorios}`);

        if (partes.length > 0) {
          // Ex: "Uniforme: Superior: Camiseta, Inferior: Calça"
          textoUniforme = `Uniforme: ${partes.join(', ')}`;
        }
      }

      // --- Formatação das Datas ---
      let listaDatas = "Datas a definir";
      if (diarias && diarias.length > 0) {
        listaDatas = diarias.map(dia => {
          const dataObj = new Date(dia.data_trabalho);
          const diaFormatado = dataObj.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
          const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(dia.cache_dia));

          const inicio = String(dia.horario_inicio_previsto).substring(0, 5);
          const fim = String(dia.horario_fim_previsto).substring(0, 5);

          return `• ${diaFormatado} (${inicio} - ${fim}): ${valorFormatado}`;
        }).join('\n');
      }

      const linkConfirmacao = this.baseUrlFrontend;

      // --- Montagem da Mensagem (Novo Formato) ---
      // Se tiver uniforme, adiciona duas quebras de linha antes dele. Se não, string vazia.
      const blocoUniforme = textoUniforme ? `\n\n${textoUniforme}` : '';

      const mensagem =
        `Olá ${promotoraNome}, você foi selecionada para participar do evento *${(clienteNome)?.toLowerCase()} – ${(tipoEventoNome)?.toLowerCase()}* nos dias

${listaDatas}${blocoUniforme}

confirme sua presença no link: ${linkConfirmacao}`;

      console.log(`[Notification] Enviando convite para Promotora ${promotoraNome} via ${nomeInstancia}`);

      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);
      await this.whatsapp.sendText(nomeInstancia, promotora.telefone, msgFinal);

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
      let nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.ESCALA_ALTERADA);

      if (!nomeInstancia) {
        nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA);
      }

      if (!nomeInstancia) return;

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
            attributes: ['data_trabalho', 'cache_dia', 'horario_inicio_previsto', 'horario_fim_previsto'],
            order: [['data_trabalho', 'ASC']]
          }
        ],
        transaction: options?.transaction
      });

      if (!alocacao || !alocacao.evento || !alocacao.promotora) return;

      const { evento, promotora, uniforme, diarias } = alocacao;
      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      // --- Lógica Dinâmica do Uniforme (Mesmo Padrão) ---
      let textoUniforme = "";
      if (uniforme) {
        const partes = [];
        if (uniforme.parte_superior) partes.push(`Superior: ${uniforme.parte_superior}`);
        if (uniforme.parte_inferior) partes.push(`Inferior: ${uniforme.parte_inferior}`);
        if (uniforme.calcados) partes.push(`Calçados: ${uniforme.calcados}`);
        if (uniforme.beleza_acessorios) partes.push(`Acessórios: ${uniforme.beleza_acessorios}`);

        if (partes.length > 0) {
          textoUniforme = `Uniforme: ${partes.join(', ')}`;
        }
      }

      // --- Lista de Datas ---
      let listaDatas = "Escala removida ou indefinida.";
      if (diarias && diarias.length > 0) {
        listaDatas = diarias.map(dia => {
          const dataObj = new Date(dia.data_trabalho);
          const diaFormatado = dataObj.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
          const inicio = String(dia.horario_inicio_previsto || '00:00').substring(0, 5);
          const fim = String(dia.horario_fim_previsto || '00:00').substring(0, 5);
          const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(dia.cache_dia));

          return `• ${diaFormatado} (${inicio} - ${fim}): ${valorFormatado}`;
        }).join('\n');
      }


      // --- Montagem da Mensagem (Padrão Unificado) ---
      const blocoUniforme = textoUniforme ? `\n\n${textoUniforme}` : '';

      const mensagem =
        `Teve uma alteração na sua escala do evento *${(clienteNome)?.toLowerCase()} – ${(tipoEventoNome)?.toLowerCase()}*. Essas são as novas datas:
        
${listaDatas}${blocoUniforme}`;

      console.log(`[Notification] Enviando aviso de alteração para ${promotoraNome}`);
      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);
      await this.whatsapp.sendText(nomeInstancia, promotora.telefone, msgFinal);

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
        const cliente = this.sanitizar(ev.cliente?.nome_fantasia);
        const tipo = this.sanitizar(ev.tipo_evento?.nome);
        return `• ${cliente} – ${tipo}`;
      }).join('\n');

      const mensagem = `*Eventos de Amanhã:*\n\n${listaEventos}`;
      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

      // 1. Envio para USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 2. Envio para GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
      }
    } catch (error: any) {
      console.error(`[Notification] Erro ao enviar resumo equipe: ${error.message}`);
    }
  }

  async notificarLembretePromotoraAmanha(evento: Evento, promotora: Promotora, diaria: DiaTrabalhoPromotora) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE);
      if (!nomeInstancia) return;

      const inicio = String(diaria.horario_inicio_previsto).substring(0, 5);
      const fim = String(diaria.horario_fim_previsto).substring(0, 5);

      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      const mensagem =
        `Olá ${promotoraNome}, lembrando que amanhã você vai participar do evento *${clienteNome}* – ${tipoEventoNome} das *${inicio} às ${fim}*`;

      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);
      await this.whatsapp.sendText(nomeInstancia, promotora.telefone, msgFinal);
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

      const horaFormatada = horaInicio.substring(0, 5);

      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      const nomeEventoStr = `*${clienteNome}* – ${tipoEventoNome}`;

      let tempoStr = "";
      if (tipo === '6h') tempoStr = "6 horas";
      else if (tipo === '1h') tempoStr = "1 hora";
      else tempoStr = "agora";

      const mensagemEquipe =
        `⏰ *Aviso*: A promotora *${promotoraNome}* vai começar a diária do evento ${nomeEventoStr} em ${tempoStr === 'agora' ? 'instantes' : tempoStr} (às ${horaFormatada}).`;

      const mensagemPromotora = tipo === 'agora'
        ? `🔴 Olá *${promotoraNome}*, o seu turno na ação ${nomeEventoStr} vai começar agora.

Não se esqueça de:
- registrar o ponto de entrada e tirar uma selfie
- preencher os formulários 
- registrar os descontos ou gasto extra se tiver
- registrar o ponto de saída

Acesse pelo link: ${this.baseUrlFrontend}`
        : `⏰ Olá *${promotoraNome}*, lembrando que seu turno na ação ${nomeEventoStr} começa em ${tempoStr}`;

      // 1. Envio EQUIPE -> USUÁRIOS
      const destinatariosEquipe = await this.buscarDestinatarios(TipoNotificacaoEnum.LEMBRETE_CONTAGEM_REGRESSIVA);
      if (destinatariosEquipe.length > 0) {
        const msgEquipeFinal = this.corrigirFormatacaoWhatsapp(mensagemEquipe);
        await this.whatsapp.sendText(nomeInstancia, destinatariosEquipe, msgEquipeFinal);
      }

      // 2. Envio EQUIPE -> GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.LEMBRETE_CONTAGEM_REGRESSIVA);
      if (destinatariosGrupos.length > 0) {
        const msgEquipeFinal = this.corrigirFormatacaoWhatsapp(mensagemEquipe);
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgEquipeFinal);
      }

      // 3. Envio PROMOTORA
      if (promotora.telefone) {
        const msgPromotoraFinal = this.corrigirFormatacaoWhatsapp(mensagemPromotora);
        await this.whatsapp.sendText(nomeInstancia, promotora.telefone, msgPromotoraFinal);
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

      const promotoraNome = this.sanitizar(registro.promotora.nome);
      const clienteNome = this.sanitizar(registro.evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(registro.evento.tipo_evento?.nome);

      let acaoDescricao = "";
      let titulo = "";

      switch (registro.tipo_registro) {
        case TipoRegistroEnum.Entrada:
          titulo = "Check-in Realizado ✅"; acaoDescricao = "bateu o ponto de entrada"; break;
        case TipoRegistroEnum.Saida:
          titulo = "Check-out Realizado 🏁"; acaoDescricao = "bateu o ponto de saída"; break;
        case TipoRegistroEnum.InicioIntervalo:
          titulo = "Pausa Iniciada ⏸️"; acaoDescricao = "saiu para intervalo no evento"; break;
        case TipoRegistroEnum.FimIntervalo:
          titulo = "Retorno de Pausa ▶️"; acaoDescricao = "retornou do intervalo no evento"; break;
        default:
          titulo = "Registro de Ponto 📍"; acaoDescricao = "registrou ponto no evento";
      }

      const mensagem = `*${titulo}*\nPromotora *${promotoraNome}* ${acaoDescricao} na ação ${clienteNome}* – ${tipoEventoNome} às ${hora}.`;
      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.REGISTRO_PONTO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        if (registro.tipo_registro === TipoRegistroEnum.Entrada && registro.foto_url) {
          await this.whatsapp.sendMedia(nomeInstancia, destinatariosUsers, {
            mediatype: "image", mimetype: "image/jpeg", media: registro.foto_url
          });
        }
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.REGISTRO_PONTO);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        if (registro.tipo_registro === TipoRegistroEnum.Entrada && registro.foto_url) {
          await this.whatsapp.sendMediaGroup(nomeInstancia, destinatariosGrupos, {
            mediatype: "image", mimetype: "image/jpeg", media: registro.foto_url
          });
        }
      }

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

      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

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
          const nomeSanitizado = this.sanitizar(alocacao.promotora?.nome || 'Promotora');
          return `- ${nomeSanitizado}: ${valorFormatado} (${datasTrabalhadas.join(', ')})`;
        }).join('\n');
      } else { textoPromotoras = "- Nenhuma promotora alocada."; }

      let textoFornecedores = "";
      let totalPagoFornecedores = 0;
      if (evento.detalhesFornecedores && evento.detalhesFornecedores.length > 0) {
        textoFornecedores = evento.detalhesFornecedores.map((assoc: EventoFornecedor) => {
          const valor = Number(assoc.valor || 0);
          totalPagoFornecedores += valor;
          const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
          const f = assoc.fornecedor as FornecedorInterface;
          const nomeForn = this.sanitizar(f?.nome);
          return `- ${nomeForn}: ${valorFormatado}`;
        }).join('\n');
      } else { textoFornecedores = "- Nenhum fornecedor vinculado."; }

      const valorRecebido = Number(evento.valor || 0);
      const custosTotais = totalPagoPromotoras + totalPagoFornecedores;
      const lucroBruto = valorRecebido - custosTotais;
      const impostos = lucroBruto > 0 ? lucroBruto * 0.15 : 0;
      const lucroLiquido = lucroBruto - impostos;
      const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      const mensagem =
        `A ação *${clienteNome}* – ${tipoEventoNome}* foi finalizada!
💵 *VALOR RECEBIDO:* ${fmt(valorRecebido)}
💰 *LUCRO BRUTO:* ${fmt(lucroBruto)}
🏛️ *IMPOSTOS/NF (15%):* -${fmt(impostos)}
✅ *LUCRO LÍQUIDO:* ${fmt(lucroLiquido)}`;


      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);
      const fileName = `Relatório Evento - ${clienteNome}.pdf`;
      console.log(`[Notification] Gerando PDF Relatório...`);
      const pdfBuffer = await pdfService.gerarPdfRelatorio(evento.toJSON());
      const pdfBase64 = pdfBuffer.toString('base64');

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.RELATORIO_FECHAMENTO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        await this.whatsapp.sendMedia(nomeInstancia, destinatariosUsers, {
          mediatype: "document", mimetype: "application/pdf", media: pdfBase64, fileName: fileName
        });
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.RELATORIO_FECHAMENTO);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        await this.whatsapp.sendMediaGroup(nomeInstancia, destinatariosGrupos, {
          mediatype: "document", mimetype: "application/pdf", media: pdfBase64, fileName: fileName
        });
      }

    } catch (error: any) {
      console.error(`[Notification] Erro relatório fechamento: ${error.message}`);
    }
  }

  async notificarRelatorioDiarioFinanceiro(lancamentos: LancamentoFinanceiro[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (!nomeInstancia) return;

      const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
      const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);
      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);

      let textoReceber = "";
      let totalReceber = 0;
      if (aReceber.length > 0) {
        textoReceber = aReceber.map(l => {
          totalReceber += Number(l.valor);
          return `🟢 Receber. - ${fmt(Number(l.valor))} - ${l.descricao}`;
        }).join('\n');
      }

      let textoPagar = "";
      let totalPagar = 0;
      if (aPagar.length > 0) {
        textoPagar = aPagar.map(l => {
          totalPagar += Number(l.valor);
          return `🔴 Pagar. - ${fmt(Number(l.valor))} - ${l.descricao}`;
        }).join('\n');
      }

      let corpoMensagem = "";
      if (textoReceber) corpoMensagem += `\n💰 *CONTAS A RECEBER: ${fmt(totalReceber)}*\n${textoReceber}\n`;
      if (textoPagar) corpoMensagem += `\n💸 *CONTAS A PAGAR: ${fmt(totalPagar)}*\n${textoPagar}\n`;

      const mensagem = lancamentos.length === 0
        ? "*Relatório Diário* ☀️\nBom dia! Nenhuma conta vence hoje."
        : `*Relatório Diário* ☀️\n ${corpoMensagem}`

      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
      }

    } catch (error: any) {
      console.error(`[Notification] Erro relatório financeiro diário: ${error.message}`);
    }
  }

  async notificarRelatorioSemanalFinanceiro(lancamentos: LancamentoFinanceiro[], inicio: Date, fim: Date) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.FINANCEIRO_SEMANAL);
      if (!nomeInstancia) return;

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
          return `🟢 ${fmtValor(Number(l.valor))} - ${l.descricao} (${dataVenc})`;
        }).join('\n');
      }

      let textoPagar = ""; let totalPagar = 0;
      if (aPagar.length > 0) {
        textoPagar = aPagar.map(l => {
          totalPagar += Number(l.valor);
          const dataVenc = l.data_vencimento ? fmtData(new Date(l.data_vencimento)) : 'S/D';
          return `🔴 ${fmtValor(Number(l.valor))} - ${l.descricao} (${dataVenc})`;
        }).join('\n');
      }

      let corpoMensagem = "";
      if (textoReceber) corpoMensagem += `\n💰 *CONTAS A RECEBER: ${fmtValor(totalReceber)}*\n${textoReceber}\n`;
      if (textoPagar) corpoMensagem += `\n💸 *CONTAS A PAGAR: ${fmtValor(totalPagar)}*\n${textoPagar}\n`;

      const mensagem =
        `*Previsão dessa semana*\n

${corpoMensagem}`;

      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
      }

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
        if (l.cliente) nomeEntidade = this.sanitizar(l.cliente.nome_fantasia);
        else if (l.fornecedor) nomeEntidade = this.sanitizar(l.fornecedor.nome);
        else if (l.promotora) nomeEntidade = this.sanitizar(l.promotora.nome);
        else if (l.descricao) nomeEntidade = l.descricao;

        return `${icone} [${tipo}] – ${fmtValor(Number(l.valor))} – ${nomeEntidade} – ${fmtData(l.data_vencimento!)}`;
      }).join('\n');

      const mensagem =
        `*Contas Vencidas* ⚠️\n

${listaVencidos}.`;

      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
      }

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
      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      const tipoFormatado = ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? 'gasto extra' : 'desconto';
      const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(ajuste.valor));

      const mensagem =
        `*Aviso* 📝\n
        A promotora ${promotoraNome} registrou ${tipoFormatado} no valor de ${valorFormatado} na ação *${clienteNome}* – ${tipoEventoNome}.\n
        Motivo do ${tipoFormatado}: ${ajuste.descricao}

${ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? '📄 *Comprovante segue abaixo.*' : ''}`;

      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        if (ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA && ajuste.comprovante_url) {
          await this.whatsapp.sendMedia(nomeInstancia, destinatariosUsers, {
            mediatype: "image", mimetype: "image/jpeg", media: ajuste.comprovante_url
          });
        }
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        if (ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA && ajuste.comprovante_url) {
          await this.whatsapp.sendMediaGroup(nomeInstancia, destinatariosGrupos, {
            mediatype: "image", mimetype: "image/jpeg", media: ajuste.comprovante_url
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

      const evento = await Evento.findByPk(eventoId, {
        include: [
          { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
          { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }
        ]
      });

      const promotora = await Promotora.findByPk(promotoraId, { attributes: ['nome'] });

      if (!evento || !promotora) return;

      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      const mensagem =
        `Foto enviada pela *${promotoraNome}*\n
        Evento: *${clienteNome}* – ${tipoEventoNome}.`;

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS);
      if (destinatariosUsers.length > 0) {
        // await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, mensagem); // Opcional mandar texto antes
        for (const url of fotoUrls) {
          await this.whatsapp.sendMedia(nomeInstancia, destinatariosUsers, {
            mediatype: "image", mimetype: "image/jpeg", media: url, caption: mensagem
          });
        }
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS);
      if (destinatariosGrupos.length > 0) {
        for (const url of fotoUrls) {
          await this.whatsapp.sendMediaGroup(nomeInstancia, destinatariosGrupos, {
            mediatype: "image", mimetype: "image/jpeg", media: url, caption: mensagem
          });
        }
      }

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar fotos do evento ${eventoId}: ${error.message}`);
    }
  }

  /**
   * Envia alertas de contas que vencem AMANHÃ (Preventivo)
   * Separa mensagens de Pagar e Receber.
   */
  async notificarAvisosPreventivos(lancamentos: LancamentoFinanceiro[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (!nomeInstancia) return;

      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);
      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);

      const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      if (aPagar.length > 0) {
        let total = 0;
        const lista = aPagar.map(l => {
          total += Number(l.valor);
          // CORREÇÃO: l.fornecedor?.nome (removido nome_fantasia)
          const entidade = this.sanitizar(l.fornecedor?.nome || l.promotora?.nome || 'Outros');
          return `🔴 ${fmtValor(Number(l.valor))} - ${entidade} - ${l.descricao}`;
        }).join('\n');

        const mensagem = `🔔 *Aviso*\n\nContas a PAGAR amanhã:\n\n${lista}\n\n💸 *Total Previsto: ${fmtValor(total)}*`;

        const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
        if (destinatariosGrupos.length > 0) {
          await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        }
      }

      if (aReceber.length > 0) {
        let total = 0;
        const lista = aReceber.map(l => {
          total += Number(l.valor);
          const entidade = this.sanitizar(l.cliente?.nome_fantasia || 'Outros');
          return `🟢 ${fmtValor(Number(l.valor))} - ${entidade} - ${l.descricao}`;
        }).join('\n');

        const mensagem = `🔔 *Aviso*\n\nValores a RECEBER amanhã:\n\n${lista}\n\n💰 *Total Previsto: ${fmtValor(total)}*`;
        const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
        if (destinatariosGrupos.length > 0) {
          await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        }
      }

    } catch (error: any) {
      console.error(`[Notification] Erro avisos preventivos: ${error.message}`);
    }
  }

  async notificarContasAtrasadas(lancamentos: LancamentoFinanceiro[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.CONTAS_VENCIDAS);
      if (!nomeInstancia) return;

      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);
      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);

      const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
      const fmtData = (d: any) => new Date(d).toLocaleDateString('pt-BR', { timeZone: 'UTC' });

      if (aPagar.length > 0) {
        let total = 0;
        const lista = aPagar.map(l => {
          total += Number(l.valor);
          // CORREÇÃO: l.fornecedor?.nome (removido nome_fantasia)
          const entidade = this.sanitizar(l.fornecedor?.nome || l.promotora?.nome || 'Outros');
          return `🔥 ${fmtValor(Number(l.valor))} - ${entidade} (Venc: ${fmtData(l.data_vencimento)})`;
        }).join('\n');

        const mensagem = `⚠️ Essas contas para pagar estão atrasadas\n\n${lista}\n\n💸 *Total em Atraso: ${fmtValor(total)}*\nPor favor, verifique o sistema.`;
        const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
        if (destinatariosGrupos.length > 0) {
          await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        }
      }

      if (aReceber.length > 0) {
        let total = 0;
        const lista = aReceber.map(l => {
          total += Number(l.valor);
          const entidade = this.sanitizar(l.cliente?.nome_fantasia || 'Outros');
          return `⚠️ ${fmtValor(Number(l.valor))} - ${entidade} (Venc: ${fmtData(l.data_vencimento)})`;
        }).join('\n');

        const mensagem = `⚠️ Essas contas para receber estão atrasadas\n\n${lista}\n\n💰 *Total Pendente: ${fmtValor(total)}*`;
        const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
        if (destinatariosGrupos.length > 0) {
          await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        }
      }

    } catch (error: any) {
      console.error(`[Notification] Erro contas atrasadas: ${error.message}`);
    }
  }

  async notificarAtrasoPonto(
    alocacao: EventoPromotora,
    tipoPonto: 'Entrada' | 'Saida',
    minutosAtraso: number
  ) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.ALERTA_ATRASO_PONTO);
      if (!nomeInstancia) return;

      const promotoraNome = this.sanitizar(alocacao.promotora?.nome || 'Promotora');
      const clienteNome = this.sanitizar(alocacao.evento?.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(alocacao.evento?.tipo_evento?.nome);
      const eventoNome = `${clienteNome} - ${tipoEventoNome}`;

      const emoji = minutosAtraso === 30 ? '🚨' : '⚠️'; // 30 min é mais crítico

      // Define a ação esperada
      const acao = tipoPonto === 'Entrada' ? 'realizar o Check-in' : 'realizar o Check-out';

      const mensagem =
        `${emoji} A promotora *${promotoraNome}* ainda bateu o ponto de entrada na ação ${eventoNome}, está *${minutosAtraso} minutos* atrasada, pode verificar com ela por favor.`;

      console.log(`[Notification] Enviando alerta de atraso (${minutosAtraso}min - ${tipoPonto}) para ${promotoraNome}`);
      const msgFinal = this.corrigirFormatacaoWhatsapp(mensagem);

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.ALERTA_ATRASO_PONTO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.ALERTA_ATRASO_PONTO);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
      }

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar atraso de ponto: ${error.message}`);
    }
  }
}

export default new NotificationService();