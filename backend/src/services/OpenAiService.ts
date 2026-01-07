import OpenAI from "openai";
import ChatContextService from "./ChatContextService";

/**
 * Tipos de intenções que a IA pode identificar.
 */
export type AnaliseIntencao = "CONFIRMADO" | "RECUSADO" | "DUVIDA" | "OUTRO";

export class OpenAiService {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  /**
   * Função principal que analisa a mensagem atual considerando o histórico da conversa.
   * Utiliza o banco de dados da Evolution para obter contexto sem sobrecarregar o banco da Oppus.
   */
  async analisarComContexto(remoteJid: string, novoTexto: string, nome: string): Promise<string> {
    try {
      // 1. Recupera as últimas 10 mensagens do histórico real no banco da Evolution
      const historico = await ChatContextService.getUltimasMensagens(remoteJid, 10);

      // 2. Constrói o array de mensagens para a OpenAI
      const messages: any[] = [
        {
          role: "system",
          content: `Você é o coordenador de escala da agência Oppus. 
          Sua tarefa é analisar a resposta da promotora ${nome} e classificar a intenção dela.
          
          REGRAS DE CLASSIFICAÇÃO:
          - CONFIRMADO: Se ela aceitar explicitamente o trabalho ou confirmar presença.
          - RECUSADO: Se ela disser que não pode, que já tem compromisso ou desistir.
          - DUVIDA: Se ela fizer perguntas sobre local, horário, uniforme ou pagamento.
          - OUTRO: Se for apenas um cumprimento (Oi, bom dia), agradecimento ou conversa casual.

          IMPORTANTE: Use o histórico de mensagens abaixo para entender o contexto. 
          Se ela disser apenas "Ok" ou "Combinado", verifique se a última mensagem enviada por nós foi um convite.
          Responda APENAS com a palavra da classificação.`
        }
      ];

      // Adiciona o histórico recuperado à memória do GPT
      historico.forEach(msg => {
        messages.push({
          role: msg.fromMe ? "assistant" : "user",
          content: msg.content
        });
      });

      // Adiciona a nova mensagem recebida
      messages.push({ role: "user", content: novoTexto });

      // 3. Chamada à API (usando gpt-4o-mini para menor custo e maior velocidade)
      const response = await this.openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: messages,
        temperature: 0, // Temperatura 0 para garantir que ele siga a instrução de retornar apenas uma palavra
        max_tokens: 20,
      });

      return response.choices[0].message.content?.toUpperCase() || "OUTRO";
    } catch (error) {
      console.error("❌ [OpenAiService] Erro ao analisar com contexto:", error);
      return "OUTRO";
    }
  }

  /**
   * Gera uma resposta humana, educada e informal para mensagens classificadas como "OUTRO".
   * Ideal para manter o engajamento sem parecer um robô rígido.
   */
  async gerarRespostaHumanizada(textoRecebido: string, nomePromotora: string): Promise<string> {
    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `Você é um coordenador de eventos da Oppus, muito simpático e prestativo.
            A promotora ${nomePromotora} te mandou uma mensagem casual. 
            Responda de forma curta, informal e amigável. Use termos como "Show", "Beleza", "Tudo certo".
            Não tente vender nada nem pedir confirmações agora.`
          },
          { role: "user", content: textoRecebido }
        ],
        temperature: 0.8, // Temperatura mais alta para variar o vocabulário
        max_tokens: 80,
      });

      return response.choices[0].message.content || "Combinado! Qualquer dúvida estou à disposição.";
    } catch (error) {
      console.error("❌ [OpenAiService] Erro ao gerar resposta humanizada:", error);
      return "Show de bola! Combinado.";
    }
  }
}

export default new OpenAiService();