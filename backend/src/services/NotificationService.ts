import { Transaction } from 'sequelize';
import { Evento, Cliente, TipoEvento, ItemEvento, Endereco, Promotora, EventoPromotora, DiaTrabalhoPromotora } from '../models';
import { EvolutionService } from './EvolutionService';
import pdfService from './PdfService';
import fs from 'fs/promises';
import path from 'path';

class NotificationService {
    private whatsapp: EvolutionService;

    constructor() {
        this.whatsapp = new EvolutionService();
    }

    // ... (método getNumerosEquipe e outros mantidos) ...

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
}

export default new NotificationService();