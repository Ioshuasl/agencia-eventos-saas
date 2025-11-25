import { Transaction } from 'sequelize';
import { Evento, Cliente, TipoEvento, ItemEvento, Endereco, Promotora, EventoPromotora, DiaTrabalhoPromotora } from '../models';
import { EvolutionService } from './EvolutionService';
import pdfService from './PdfService';
import fs from 'fs/promises';
import path from 'path';

class NotificationService {
    private whatsapp: EvolutionService;
    private baseUrlFrontend: string;

    constructor() {
        this.whatsapp = new EvolutionService();
        this.baseUrlFrontend = 'https://projeto-oppus-app.lwcbm0.easypanel.host/promotora/login';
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
                `*1. Orçamento aprovado*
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

            // Garante que a pasta existe antes de tentar salvar
            try {
                await fs.access(tempDir);
            } catch {
                await fs.mkdir(tempDir, { recursive: true });
            }

            pdfPath = path.join(tempDir, fileName);
            // --------------------------------

            console.log(`[Notification] Gerando PDF em: ${pdfPath}`);
            await pdfService.gerarPdfOrcamento(evento.toJSON(), pdfPath);

            // Envio (Hardcoded por enquanto)
            const destinatarios = ["5562984883324"];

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
                    // Verifica se o arquivo existe antes de tentar deletar
                    await fs.unlink(pdfPath);
                    console.log(`[Notification] Arquivo temporário removido.`);
                } catch (unlinkError) {
                    // Ignora erro se o arquivo nem chegou a ser criado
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
`*2. Promotora pré-selecionada* 🎉
Olá ${promotora.nome}, você foi pré-selecionada!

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

      const destinatarios = ["5562984883324"]; 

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
}

export default new NotificationService();