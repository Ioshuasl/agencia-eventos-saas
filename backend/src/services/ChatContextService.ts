// src/services/ChatContextService.ts
import evoSequelize from '../config/evolutionDatabase';
import { QueryTypes } from 'sequelize';

export interface IHistoricoMensagem {
  fromMe: boolean;
  content: string;
}

class ChatContextService {
  /**
   * Busca o histórico acessando as propriedades dentro da coluna JSONB "key".
   */
  async getUltimasMensagens(remoteJid: string, limit: number = 10): Promise<IHistoricoMensagem[]> {
    try {
      // Usamos ->> para extrair o valor de texto de dentro do campo JSON "key"
      const query = `
        SELECT 
          "key"->>'fromMe' AS "fromMe", 
          "message" 
        FROM "Message" 
        WHERE "key"->>'remoteJid' = :remoteJid 
        ORDER BY "messageTimestamp" DESC 
        LIMIT :limit
      `;

      const results = await evoSequelize.query(query, {
        replacements: { remoteJid, limit },
        type: QueryTypes.SELECT
      }) as any[];

      // Invertemos para ordem cronológica e tratamos os dados
      return results.reverse().map(msg => {
        // Extrai o texto de dentro do objeto JSON "message"
        const conteudo = msg.message?.conversation || 
                         msg.message?.extendedTextMessage?.text || 
                         "";

        return {
          // O PostgreSQL retorna strings 'true'/'false' do JSONB, convertemos para boolean
          fromMe: msg.fromMe === 'true' || msg.fromMe === true,
          content: conteudo
        };
      });
    } catch (error) {
      console.error("❌ Erro ao buscar contexto no banco Evolution:", error);
      return [];
    }
  }
}

export default new ChatContextService();