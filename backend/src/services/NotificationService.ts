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
import MensagemTemplate from '../models/Whatsapp/MensagemTemplateModels';
import { NotificationPayload } from '../config/NotificationDefinitions';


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

  private async processarMensagem<T extends TipoNotificacaoEnum>(
    tipo: TipoNotificacaoEnum,
    variante: string, // <--- Importante: Agora pedimos a variante
    variaveis: NotificationPayload<T>,
    mensagemPadrao: string
  ): Promise<string> {
    try {
      // Busca template específico (ex: Contagem Regressiva -> Variante: 'equipe')
      const template = await MensagemTemplate.findOne({ 
        where: { tipo, variante, ativo: true } 
      });

      if (template && template.conteudo) {
        let textoFinal = template.conteudo;
        
        Object.keys(variaveis).forEach(chave => {
          const valor = variaveis[chave] !== undefined && variaveis[chave] !== null ? String(variaveis[chave]) : '';
          const regex = new RegExp(`{{${chave}}}`, 'g');
          textoFinal = textoFinal.replace(regex, valor);
        });

        return this.corrigirFormatacaoWhatsapp(textoFinal);
      }
    } catch (error) {
      console.warn(`[Notification] Template não encontrado para ${tipo}/${variante}, usando hardcoded.`);
    }

    // Se não achar no banco, usa o padrão hardcoded para não quebrar o sistema
    return this.corrigirFormatacaoWhatsapp(mensagemPadrao);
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

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        clienteNome,
        tipoEventoNome
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao =
`*Orçamento aprovado*
*Evento:* {{clienteNome}} – {{tipoEventoNome}}

📄 PDF do Orçamento da ação:`;

      // 3. Processar Template (Busca no banco ou usa fallback)
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.ORCAMENTO_APROVADO,
        'padrao',
        variaveis,
        mensagemPadrao
      );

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

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        promotoraNome,
        clienteNome,
        tipoEventoNome,
        listaDatas,
        textoUniforme,
        linkConfirmacao
      };

      // =======================================================================
      // CANAL 1: AVISO PARA EQUIPE INTERNA (Users + Grupos)
      // =======================================================================

      const msgEquipePadrao = `ℹ️ *Aviso*: A promotora *{{promotoraNome}}* foi pré-selecionada para o evento *{{clienteNome}}* – {{tipoEventoNome}}.`;

      // Busca Template Variante 'equipe'
      const msgEquipeFinal = await this.processarMensagem(
        TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA,
        'equipe',
        variaveis,
        msgEquipePadrao
      );

      // Envio Equipe -> Users
      const destUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA);
      if (destUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destUsers, msgEquipeFinal);
      }

      // Envio Equipe -> Grupos
      const destGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA);
      if (destGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destGrupos, msgEquipeFinal);
      }

      // =======================================================================
      // CANAL 2: CONVITE PARA PROMOTORA (Pessoal)
      // =======================================================================

      if (promotora.telefone) {
        const blocoUniforme = textoUniforme ? `\n\n{{textoUniforme}}` : '';
        const mensagemPadrao =
`Olá {{promotoraNome}}, você foi selecionada para participar do evento *{{clienteNome}} – {{tipoEventoNome}}* nos dias

{{listaDatas}}${blocoUniforme}

confirme sua presença no link: {{linkConfirmacao}}`;

        // Busca Template Variante 'padrao'
        const msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA,
          'padrao',
          variaveis,
          mensagemPadrao
        );

        console.log(`[Notification] Enviando convite para Promotora ${promotoraNome} via ${nomeInstancia}`);
        await this.whatsapp.sendText(nomeInstancia, promotora.telefone, msgFinal);

        if (uniforme?.foto_url) {
          await this.whatsapp.sendMedia(nomeInstancia, promotora.telefone, {
            mediatype: "image",
            mimetype: "image/jpeg",
            media: uniforme.foto_url,
            caption: "Foto do uniforme."
          });
        }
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

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        promotoraNome,
        clienteNome,
        tipoEventoNome,
        listaDatas,
        textoUniforme
      };

      // 2. Mensagem Padrão (Fallback)
      // Nota: Mantive a estrutura original. Caso queira o blocoUniforme com quebras de linha condicionais perfeitas, 
      // recomenda-se ajustar isso dentro do conteúdo do template no banco ou aceitar o padrão abaixo.
      const mensagemPadrao =
`Teve uma alteração na sua escala do evento *{{clienteNome}} – {{tipoEventoNome}}*. Essas são as novas datas:
        
{{listaDatas}}

{{textoUniforme}}`;

      // 3. Processar Template (Busca no banco ou usa fallback)
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.ESCALA_ALTERADA,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      console.log(`[Notification] Enviando aviso de alteração para ${promotoraNome}`);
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

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        listaEventos,
        totalEventos: eventos.length // Disponibilizei o total caso queira usar no template futuro
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao = `*Eventos de Amanhã:*\n\n{{listaEventos}}`;

      // 3. Processar Template (Busca no banco ou usa fallback)
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      // 4. Envio para USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 5. Envio para GRUPOS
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
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.PROMOTORA_LEMBRETE_AMANHA);
      if (!nomeInstancia) return;

      // Verificação de segurança para o telefone (boa prática)
      if (!promotora.telefone) return;

      const inicio = String(diaria.horario_inicio_previsto).substring(0, 5);
      const fim = String(diaria.horario_fim_previsto).substring(0, 5);

      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      // 1. Preparar Variáveis
      const variaveis = {
        promotoraNome,
        clienteNome,
        tipoEventoNome,
        horarioInicio: inicio,
        horarioFim: fim
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao =
        `Olá {{promotoraNome}}, lembrando que amanhã você vai participar do evento *{{clienteNome}}* – {{tipoEventoNome}} das *{{horarioInicio}} às {{horarioFim}}*`;

      // 3. Processar Template
      // Usamos uma variante específica ('promotora_lembrete') para não conflitar com o resumo da equipe
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.PROMOTORA_LEMBRETE_AMANHA,
        'promotora_lembrete',
        variaveis,
        mensagemPadrao
      );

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
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA);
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

      // 1. Preparar Variáveis Comuns
      const variaveisBase = {
        promotoraNome,
        clienteNome,
        tipoEventoNome,
        nomeEventoStr, // Passamos a string formatada para facilitar o fallback
        horaInicio: horaFormatada,
        linkApp: this.baseUrlFrontend
      };

      // =======================================================================
      // CANAL 1: EQUIPE (Users + Grupos)
      // =======================================================================
      
      // Ajuste específico do texto de tempo para a equipe ("instantes" vs "agora")
      const variaveisEquipe = {
        ...variaveisBase,
        tempoRestante: tipo === 'agora' ? 'instantes' : tempoStr
      };

      const mensagemEquipePadrao = 
        `⏰ *Aviso*: A promotora *{{promotoraNome}}* vai começar a diária do evento {{nomeEventoStr}} em {{tempoRestante}} (às {{horaInicio}}).`;

      // Variante: 'equipe'
      const msgEquipeFinal = await this.processarMensagem(
        TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA,
        'equipe',
        variaveisEquipe,
        mensagemEquipePadrao
      );

      // Envio EQUIPE -> USUÁRIOS
      const destinatariosEquipe = await this.buscarDestinatarios(TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA);
      if (destinatariosEquipe.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosEquipe, msgEquipeFinal);
      }

      // Envio EQUIPE -> GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgEquipeFinal);
      }

      // =======================================================================
      // CANAL 2: PROMOTORA (Individual)
      // =======================================================================

      if (promotora.telefone) {
        // Ajuste específico do texto de tempo para a promotora
        const variaveisPromotora = {
            ...variaveisBase,
            tempoRestante: tempoStr
        };

        // Define variante e mensagem padrão baseado no tipo
        let variantePromotora = 'promotora_lembrete';
        let mensagemPromotoraPadrao = `⏰ Olá *{{promotoraNome}}*, lembrando que seu turno na ação {{nomeEventoStr}} começa em {{tempoRestante}}`;

        if (tipo === 'agora') {
          variantePromotora = 'promotora_agora';
          mensagemPromotoraPadrao = 
`🔴 Olá *{{promotoraNome}}*, o seu turno na ação {{nomeEventoStr}} vai começar agora.

Não se esqueça de:
- registrar o ponto de entrada e tirar uma selfie
- preencher os formulários 
- registrar os descontos ou gasto extra se tiver
- registrar o ponto de saída

Acesse pelo link: {{linkApp}}`;
        }

        const msgPromotoraFinal = await this.processarMensagem(
          TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA,
          variantePromotora,
          variaveisPromotora,
          mensagemPromotoraPadrao
        );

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

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        promotoraNome,
        clienteNome,
        tipoEventoNome,
        horaRegistro: hora,
        tituloAcao: titulo,
        descricaoAcao: acaoDescricao
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao = `*{{tituloAcao}}*\nPromotora *{{promotoraNome}}* {{descricaoAcao}} na ação {{clienteNome}}* – {{tipoEventoNome}} às {{horaRegistro}}.`;

      // 3. Processar Template (Variante: 'padrao')
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.REGISTRO_PONTO,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      // 4. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.REGISTRO_PONTO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        if (registro.tipo_registro === TipoRegistroEnum.Entrada && registro.foto_url) {
          await this.whatsapp.sendMedia(nomeInstancia, destinatariosUsers, {
            mediatype: "image", mimetype: "image/jpeg", media: registro.foto_url
          });
        }
      }

      // 5. GRUPOS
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

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        clienteNome,
        tipoEventoNome,
        valorRecebido: fmt(valorRecebido),
        lucroBruto: fmt(lucroBruto),
        impostos: fmt(impostos),
        lucroLiquido: fmt(lucroLiquido)
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao =
`A ação *{{clienteNome}}* – {{tipoEventoNome}}* foi finalizada!
💵 *VALOR RECEBIDO:* {{valorRecebido}}
💰 *LUCRO BRUTO:* {{lucroBruto}}
🏛️ *IMPOSTOS/NF (15%):* -{{impostos}}
✅ *LUCRO LÍQUIDO:* {{lucroLiquido}}`;

      // 3. Processar Template (Variante: 'padrao')
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.RELATORIO_FECHAMENTO,
        'padrao',
        variaveis,
        mensagemPadrao
      );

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

      // --- Lógica de Recebimentos ---
      let textoReceber = "";
      let totalReceber = 0;
      if (aReceber.length > 0) {
        textoReceber = aReceber.map(l => {
          totalReceber += Number(l.valor);
          return `🟢 Receber. - ${fmt(Number(l.valor))} - ${l.descricao}`;
        }).join('\n');
      }

      // --- Lógica de Pagamentos ---
      let textoPagar = "";
      let totalPagar = 0;
      if (aPagar.length > 0) {
        textoPagar = aPagar.map(l => {
          totalPagar += Number(l.valor);
          return `🔴 Pagar. - ${fmt(Number(l.valor))} - ${l.descricao}`;
        }).join('\n');
      }

      // --- Construção do Corpo da Mensagem ---
      let corpoMensagem = "";
      if (textoReceber) corpoMensagem += `\n💰 *CONTAS A RECEBER: ${fmt(totalReceber)}*\n${textoReceber}\n`;
      if (textoPagar) corpoMensagem += `\n💸 *CONTAS A PAGAR: ${fmt(totalPagar)}*\n${textoPagar}\n`;

      let msgFinal = "";

      // CASO 1: SEM MOVIMENTO
      if (lancamentos.length === 0) {
        const variaveis = { dataHoje: hoje };
        const mensagemPadrao = "*Relatório Diário* ☀️\nBom dia! Nenhuma conta vence hoje.";

        msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.FINANCEIRO_DIARIO,
          'sem_movimento',
          variaveis,
          mensagemPadrao
        );
      }
      // CASO 2: COM MOVIMENTO (PADRÃO)
      else {
        const variaveis = {
          dataHoje: hoje,
          corpoRelatorio: corpoMensagem
        };

        const mensagemPadrao = `*Relatório Diário* ☀️\n ${corpoMensagem}`;

        msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.FINANCEIRO_DIARIO,
          'padrao',
          variaveis,
          mensagemPadrao
        );
      }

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

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        periodo, // Disponível para uso: {{periodo}}
        corpoMensagem,
        totalReceber: fmtValor(totalReceber),
        totalPagar: fmtValor(totalPagar)
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao = `*Previsão dessa semana*\n\n{{corpoMensagem}}`;

      // 3. Processar Template
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.FINANCEIRO_SEMANAL,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      // 1. USUÁRIOS (Mantido FINANCEIRO_DIARIO conforme seu snippet original)
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_SEMANAL);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 2. GRUPOS (Mantido FINANCEIRO_DIARIO conforme seu snippet original)
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.FINANCEIRO_SEMANAL);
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

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        listaVencidos
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao = `*Contas Vencidas* ⚠️\n\n\n{{listaVencidos}}.`;

      // 3. Processar Template
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.CONTAS_VENCIDAS,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      // 1. USUÁRIOS (Mantido FINANCEIRO_DIARIO conforme seu snippet original)
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.CONTAS_VENCIDAS);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 2. GRUPOS (Mantido FINANCEIRO_DIARIO conforme seu snippet original)
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.CONTAS_VENCIDAS);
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
      
      // Lógica para o texto condicional do comprovante
      const textoComprovante = ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? '📄 *Comprovante segue abaixo.*' : '';

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        promotoraNome,
        clienteNome,
        tipoEventoNome,
        tipoAjuste: tipoFormatado,
        valor: valorFormatado,
        motivo: ajuste.descricao || '',
        textoComprovante
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao =
        `*Aviso* 📝\n
        A promotora {{promotoraNome}} registrou {{tipoAjuste}} no valor de {{valor}} na ação *{{clienteNome}}* – {{tipoEventoNome}}.\n
        Motivo do {{tipoAjuste}}: {{motivo}}

{{textoComprovante}}`;

      // 3. Processar Template
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.AJUSTE_DIARIA,
        'padrao',
        variaveis,
        mensagemPadrao
      );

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

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        promotoraNome,
        clienteNome,
        tipoEventoNome
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao =
        `Foto enviada pela *{{promotoraNome}}*\nEvento: *{{clienteNome}}* – {{tipoEventoNome}}.`;

      // 3. Processar Template (Variante: 'padrao')
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS);
      if (destinatariosUsers.length > 0) {
        // Envia cada foto com a legenda do template
        for (const url of fotoUrls) {
          await this.whatsapp.sendMedia(nomeInstancia, destinatariosUsers, {
            mediatype: "image", mimetype: "image/jpeg", media: url, caption: msgFinal
          });
        }
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS);
      if (destinatariosGrupos.length > 0) {
        // Envia cada foto com a legenda do template
        for (const url of fotoUrls) {
          await this.whatsapp.sendMediaGroup(nomeInstancia, destinatariosGrupos, {
            mediatype: "image", mimetype: "image/jpeg", media: url, caption: msgFinal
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
  /**
   * Envia alertas de contas que vencem AMANHÃ (Preventivo)
   * Separa mensagens de Pagar e Receber.
   */
  async notificarAvisosPreventivos(lancamentos: LancamentoFinanceiro[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO);
      if (!nomeInstancia) return;

      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);
      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);

      const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      // --- BLOCO 1: CONTAS A PAGAR ---
      if (aPagar.length > 0) {
        let total = 0;
        const lista = aPagar.map(l => {
          total += Number(l.valor);
          // CORREÇÃO: l.fornecedor?.nome (removido nome_fantasia)
          const entidade = this.sanitizar(l.fornecedor?.nome || l.promotora?.nome || 'Outros');
          return `🔴 ${fmtValor(Number(l.valor))} - ${entidade} - ${l.descricao}`;
        }).join('\n');

        const variaveis = {
          lista,
          total: fmtValor(total)
        };

        const mensagemPadrao = `🔔 *Aviso*\n\nContas a PAGAR amanhã:\n\n{{lista}}\n\n💸 *Total Previsto: {{total}}*`;

        const msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO,
          'preventivo_pagar',
          variaveis,
          mensagemPadrao
        );

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO);
        if (destinatariosGrupos.length > 0) {
          await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        }
      }

      // --- BLOCO 2: CONTAS A RECEBER ---
      if (aReceber.length > 0) {
        let total = 0;
        const lista = aReceber.map(l => {
          total += Number(l.valor);
          const entidade = this.sanitizar(l.cliente?.nome_fantasia || 'Outros');
          return `🟢 ${fmtValor(Number(l.valor))} - ${entidade} - ${l.descricao}`;
        }).join('\n');

        const variaveis = {
          lista,
          total: fmtValor(total)
        };

        const mensagemPadrao = `🔔 *Aviso*\n\nValores a RECEBER amanhã:\n\n{{lista}}\n\n💰 *Total Previsto: {{total}}*`;

        const msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO,
          'preventivo_receber',
          variaveis,
          mensagemPadrao
        );

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO);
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
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS);
      if (!nomeInstancia) return;

      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);
      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);

      const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
      const fmtData = (d: any) => new Date(d).toLocaleDateString('pt-BR', { timeZone: 'UTC' });

      // --- BLOCO 1: CONTAS A PAGAR ATRASADAS ---
      if (aPagar.length > 0) {
        let total = 0;
        const lista = aPagar.map(l => {
          total += Number(l.valor);
          // CORREÇÃO: l.fornecedor?.nome (removido nome_fantasia)
          const entidade = this.sanitizar(l.fornecedor?.nome || l.promotora?.nome || 'Outros');
          return `🔥 ${fmtValor(Number(l.valor))} - ${entidade} (Venc: ${fmtData(l.data_vencimento)})`;
        }).join('\n');

        const variaveis = {
          lista,
          total: fmtValor(total)
        };

        const mensagemPadrao = `⚠️ Essas contas para pagar estão atrasadas\n\n{{lista}}\n\n💸 *Total em Atraso: {{total}}*\nPor favor, verifique o sistema.`;

        // Processar Template (Variante: 'atraso_pagar')
        const msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS,
          'atraso_pagar',
          variaveis,
          mensagemPadrao
        );

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS);
        if (destinatariosGrupos.length > 0) {
          await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        }
      }

      // --- BLOCO 2: CONTAS A RECEBER ATRASADAS ---
      if (aReceber.length > 0) {
        let total = 0;
        const lista = aReceber.map(l => {
          total += Number(l.valor);
          const entidade = this.sanitizar(l.cliente?.nome_fantasia || 'Outros');
          return `⚠️ ${fmtValor(Number(l.valor))} - ${entidade} (Venc: ${fmtData(l.data_vencimento)})`;
        }).join('\n');

        const variaveis = {
          lista,
          total: fmtValor(total)
        };

        const mensagemPadrao = `⚠️ Essas contas para receber estão atrasadas\n\n{{lista}}\n\n💰 *Total Pendente: {{total}}*`;

        // Processar Template (Variante: 'atraso_receber')
        const msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS,
          'atraso_receber',
          variaveis,
          mensagemPadrao
        );

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS);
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

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        promotoraNome,
        eventoNome,
        minutosAtraso,
        emoji,
        tipoPonto,
        acao // Ex: "realizar o Check-in"
      };

      // 2. Mensagem Padrão (Fallback)
      // Ajustado para usar a variável {{acao}}, corrigindo o texto fixo "ponto de entrada" do original
      const mensagemPadrao =
        `{{emoji}} A promotora *{{promotoraNome}}* ainda não realizou a ação de {{acao}} na ação {{eventoNome}}, está *{{minutosAtraso}} minutos* atrasada, pode verificar com ela por favor.`;

      // 3. Processar Template
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.ALERTA_ATRASO_PONTO,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      console.log(`[Notification] Enviando alerta de atraso (${minutosAtraso}min - ${tipoPonto}) para ${promotoraNome}`);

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