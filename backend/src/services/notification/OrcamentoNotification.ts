import fsPromises from 'fs/promises';
import { NotificationBase } from './NotificationBase';
import { TipoNotificacaoEnum } from '../../enum/TipoNotificacaoEnum';
import { Evento, Cliente, TipoEvento, ItemEvento, Endereco } from '../../models'; // Ajuste imports
import pdfService from '../PdfService';

export class OrcamentoNotification extends NotificationBase {
  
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
}