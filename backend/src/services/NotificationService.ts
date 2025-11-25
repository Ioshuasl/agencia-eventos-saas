import { Evento, Cliente, TipoEvento, ItemEvento, Endereco } from '../models';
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
}

export default new NotificationService();