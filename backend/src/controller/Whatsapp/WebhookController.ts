import { Request, Response } from 'express';
import OpenAiService from '../../services/OpenAiService';
import { EvolutionService } from '../../services/EvolutionService';
import Promotora from '../../models/Promotora/PromotoraModels';
import Usuario from '../../models/Usuario/UsuarioModels';
import { Op } from 'sequelize';

class WebhookController {
    /**
     * Handler principal do Webhook da Evolution API.
     * O uso de Arrow Function (handle = ...) é essencial para manter o contexto do 'this' 
     * ao ser chamado pelas rotas do Express.
     */
    handle = async (req: Request, res: Response) => {
        try {
            const payload = req.body;
            const eventType = payload.event;

            // Resposta imediata de 200 OK para evitar que a Evolution API tente reenviar o mesmo evento
            res.status(200).json({ status: 'success' });

            // Processamos apenas eventos de novas mensagens (upsert)
            if (eventType === 'messages.upsert') {
                await this.processIncomingMessage(payload.data);
            }
        } catch (error: any) {
            console.error("❌ [WebhookController] Erro ao processar webhook:", error.message);
        }
    }

    // Lógica sugerida para o WebhookController
    private async identificarPerfil(remoteJid: string) {
        const telefone = remoteJid.split('@')[0]; // Extrai o número

        // 1. Tenta buscar na tabela de Promotoras
        const promotora = await Promotora.findOne({ where: { telefone: { [Op.like]: `%${telefone}%` } } });
        if (promotora) return { role: 'PROMOTORA', data: promotora };

        // 2. Se não achar, tenta na tabela de Usuários (Admin)
        const usuario = await Usuario.findOne({ where: { numero_telefone: { [Op.like]: `%${telefone}%` } } });
        if (usuario) return { role: 'ADMIN', data: usuario };

        return { role: 'DESCONHECIDO', data: null };
    }

    /**
     * Filtra e processa mensagens individuais recebidas.
     */
    private processIncomingMessage = async (data: any) => {
        const key = data.key;
        const remoteJid = key?.remoteJid;
        const fromMe = key?.fromMe;
        const pushName = data.pushName || 'Promotora';
        const message = data.message;
        const instanceName = data.instanceId;

        // --- 1. FILTROS DE SEGURANÇA E ESCALABILIDADE ---
        // Ignora mensagens enviadas pelo próprio sistema (evita loops infinitos)
        if (fromMe === true) return;

        // Ignora mensagens vindas de grupos (foca apenas no atendimento 1:1)
        if (remoteJid?.includes('@g.us')) return;

        // --- 2. EXTRAÇÃO DE CONTEÚDO ---
        const texto = message?.conversation || message?.extendedTextMessage?.text;
        const image = message?.imageMessage;
        const sticker = message?.stickerMessage;

        // Log visual para monitoramento no terminal
        console.log(`\n=========================================`);
        console.log(`📩 MENSAGEM DE: ${pushName} (${remoteJid})`);

        if (image) console.log(`📸 Imagem recebida. Legenda: ${image.caption || 'Sem legenda'}`);
        if (sticker) console.log(`✨ Sticker recebido.`);

        // --- 3. INTELIGÊNCIA ARTIFICIAL COM GESTÃO DE CONTEXTO ---
        if (texto) {
            console.log(`💬 Texto recebido: "${texto}"`);

            try {
                /**
                 * Chamar a IA com contexto recuperado do banco da Evolution.
                 * O retorno agora é no formato: "INTENCAO | RESPOSTA_HUMANIZADA"
                 */
                const analiseCompleta = await OpenAiService.analisarComContexto(remoteJid, texto, pushName);

                // Separa a intenção do texto humanizado usando o separador "|"
                let categoria: string;
                let respostaIA: string;

                if (analiseCompleta.includes('|')) {
                    const partes = analiseCompleta.split('|');
                    categoria = partes[0].trim().toUpperCase();
                    respostaIA = partes.slice(1).join('|').trim();
                } else {
                    // Se a IA responder apenas o texto, assumimos que é OUTRO
                    categoria = "OUTRO";
                    respostaIA = analiseCompleta.trim();
                }

                console.log(`🤖 Categoria identificada: ${categoria}`);
                console.log(`🤖 Resposta gerada: "${respostaIA}"`);

                const whatsapp = new EvolutionService();

                // --- 4. TOMADA DE DECISÃO BASEADA NA INTENÇÃO ---
                switch (categoria) {
                    case "OUTRO":
                    case "DUVIDA":
                        // Envia a resposta humanizada gerada pela IA (Small Talk ou dúvidas do histórico)
                        if (respostaIA) {
                            await whatsapp.sendText("Teste Teste", remoteJid, respostaIA);
                            console.log(`📤 Resposta social enviada com sucesso.`);
                        }
                        break;

                    case "CONFIRMADO":
                        console.log(`✅ Ação: Marcar como confirmado no banco de dados (futura implementação).`);
                        // Envia a resposta de confirmação que a IA preparou
                        await whatsapp.sendText("Teste Teste", remoteJid, respostaIA || "Show! Já confirmei aqui sua participação.");
                        break;

                    case "RECUSADO":
                        console.log(`❌ Ação: Marcar como recusado no banco de dados (futura implementação).`);
                        await whatsapp.sendText("Teste Teste", remoteJid, respostaIA || "Entendido. Fica para uma próxima!");
                        break;

                    default:
                        console.log(`⚠️ Categoria inesperada: ${categoria}. Nenhuma ação automática tomada.`);
                }

            } catch (error: any) {
                console.error("❌ [WebhookController] Erro ao integrar com IA:", error.message);
            }
        }

        console.log(`=========================================\n`);
    }
}

export default new WebhookController();