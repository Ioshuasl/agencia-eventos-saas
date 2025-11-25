import axios, { AxiosInstance } from "axios";
import fs from "fs/promises";

// --- Interfaces de Tipagem ---
export interface IMediaOptions {
  mediatype: "image" | "video" | "audio" | "document" | "sticker";
  mimetype: string;
  media: string; // Base64 ou URL
  caption?: string;
  fileName?: string;
  linkPreview?: boolean;
}

export interface ICreateInstanceOptions {
  instanceName: string;
  token: string;
  qrcode?: boolean;
  integration?: string;
  rejectCall?: boolean;
  groupsIgnore?: boolean;
  alwaysOnline?: boolean;
  readMessages?: boolean;
  readStatus?: boolean;
  syncFullHistory?: boolean;
  [key: string]: any; 
}

export class EvolutionService {
  private baseUrl: string;
  private apiKey: string;
  private instanceName: string;
  private http: AxiosInstance;

  constructor() {
    this.baseUrl = process.env.EVOLUTION_API_URL || "";
    this.apiKey = process.env.EVOLUTION_API_KEY || "";
    this.instanceName = process.env.EVOLUTION_INSTANCE_NAME || "default";

    if (!this.baseUrl || !this.apiKey) {
      console.warn("⚠️ [EvolutionService] Variáveis de ambiente não definidas.");
    }

    this.http = axios.create({
      baseURL: this.baseUrl,
      headers: {
        "Content-Type": "application/json",
        apikey: this.apiKey,
      },
    });
  }

  // --- NOVO MÉTODO DE FORMATAÇÃO ---
  /**
   * Garante que o número esteja no formato 5562999999999
   * Remove caracteres especiais e adiciona 55 se faltar.
   */
  private formatNumber(numero: string): string {
    // 1. Remove tudo que não for dígito (ex: (62) 9.8888-8888 -> 62988888888)
    let limpo = numero.replace(/\D/g, '');

    // 2. Se tiver 10 ou 11 dígitos (DDD + Numero), assume Brasil e adiciona 55
    // Ex: 62988888888 (11 dígitos) -> 5562988888888
    if (limpo.length === 10 || limpo.length === 11) {
      limpo = `55${limpo}`;
    }

    // 3. Se já tiver 12 ou 13 dígitos (já tem DDI), mantém.
    // Ex: 5562988888888 -> Mantém
    
    // 4. Retorna com o sufixo do whatsapp se necessário (algumas APIs pedem @s.whatsapp.net, 
    // mas a Evolution geralmente aceita só o numero no body. Vamos mandar só o numero limpo).
    return limpo;
  }

  private async fileToBase64(filePath: string): Promise<string> {
    try {
      const file = await fs.readFile(filePath);
      return file.toString("base64");
    } catch (error) {
      console.error(`❌ [EvolutionService] Erro ao ler arquivo: ${filePath}`, error);
      throw new Error("Falha ao converter arquivo local para Base64.");
    }
  }

  async sendText(
    numeros: string | string[],
    mensagens: string | string[],
    delay: number = 1000
  ): Promise<void> {
    const listaNumeros = Array.isArray(numeros) ? numeros : [numeros];
    const listaMensagens = Array.isArray(mensagens) ? mensagens : [mensagens];
    const endpoint = `/message/sendText/${this.instanceName}`;

    for (const rawNumber of listaNumeros) {
      // APLICA A FORMATAÇÃO AQUI
      const numeroFormatado = this.formatNumber(rawNumber); 
      
      console.log(`\n📨 [EvolutionService] Enviando texto para: ${numeroFormatado} (Original: ${rawNumber})`);

      for (let i = 0; i < listaMensagens.length; i++) {
        const text = listaMensagens[i];
        try {
          const response = await this.http.post(endpoint, {
            number: numeroFormatado, // Usa o número corrigido
            text: text,
            delay: delay,
          });
          
          console.log(`   ✔️ Msg enviada (${i + 1}/${listaMensagens.length}) ID: ${response.data?.messageId}`);

          if (i < listaMensagens.length - 1 && delay > 0) {
            await new Promise((resolve) => setTimeout(resolve, delay));
          }
        } catch (error: any) {
          console.error(`   ❌ Erro ao enviar para ${numeroFormatado}:`, error.response?.data || error.message);
          // Optei por não dar throw aqui para tentar enviar para os próximos números da lista, se houver.
        }
      }
    }
  }

  async sendMedia(
    numeros: string | string[],
    midia: IMediaOptions,
    delay: number = 0
  ): Promise<void> {
    const listaNumeros = Array.isArray(numeros) ? numeros : [numeros];
    const endpoint = `/message/sendMedia/${this.instanceName}`;

    for (const rawNumber of listaNumeros) {
      // APLICA A FORMATAÇÃO AQUI TAMBÉM
      const numeroFormatado = this.formatNumber(rawNumber);

      console.log(`\n📤 [EvolutionService] Enviando mídia (${midia.mediatype}) para: ${numeroFormatado}`);

      try {
        const payload = {
            number: numeroFormatado, // Usa o número corrigido
            mediatype: midia.mediatype,
            mimetype: midia.mimetype,
            caption: midia.caption || "",
            media: midia.media,
            fileName: midia.fileName,
            delay: delay,
            linkPreview: midia.linkPreview ?? false
        };

        const response = await this.http.post(endpoint, payload);
        console.log("   ✔️ Mídia enviada com sucesso!");

        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));

      } catch (error: any) {
        console.error(`   ❌ Erro ao enviar mídia para ${numeroFormatado}:`, error.response?.data || error.message);
        throw error; 
      }
    }
  }

  async sendLocalFile(
    numeros: string | string[],
    caminhoArquivo: string,
    mimetype: string = "application/pdf",
    fileName: string = "documento.pdf",
    caption: string = "",
    delay: number = 0
  ): Promise<void> {
    
    const base64 = await this.fileToBase64(caminhoArquivo);
    
    let mediaType: IMediaOptions['mediatype'] = "document";
    if (mimetype.startsWith("image/")) mediaType = "image";
    else if (mimetype.startsWith("video/")) mediaType = "video";
    else if (mimetype.startsWith("audio/")) mediaType = "audio";

    const mediaObject: IMediaOptions = {
      mediatype: mediaType,
      mimetype: mimetype,
      media: base64,
      fileName: fileName,
      caption: caption
    };

    // sendMedia já aplica a formatação, então só repassamos
    await this.sendMedia(numeros, mediaObject, delay);
  }

  // ... (createInstance, connectInstance e fetchInstances mantidos iguais) ...
  async createInstance(options: ICreateInstanceOptions): Promise<any> {
      const endpoint = `/instance/create`;
      const payload = {
        qrcode: true,
        integration: "WHATSAPP-BAILEYS",
        rejectCall: false,
        groupsIgnore: false,
        alwaysOnline: true,
        readMessages: true,
        readStatus: true,
        syncFullHistory: false,
        ...options 
      };
      try {
        console.log(`📦 [EvolutionService] Criando instância "${options.instanceName}"...`);
        const response = await this.http.post(endpoint, payload);
        console.log("✅ Instância criada com sucesso!");
        return response.data;
      } catch (error: any) {
        console.error("❌ Erro ao criar instância:", error.response?.data || error.message);
        throw error;
      }
    }
  
    async connectInstance(instanceName: string = this.instanceName): Promise<any> {
      const endpoint = `/instance/connect/${instanceName}`;
      try {
        const response = await this.http.get(endpoint);
        console.log(`✅ [EvolutionService] Conectado à instância: ${instanceName}`);
        return response.data;
      } catch (error: any) {
        console.error("❌ Erro ao conectar instância:", error.response?.data || error.message);
        throw error;
      }
    }
  
    async fetchInstances(): Promise<any> {
      const endpoint = `/instance/fetchInstances`;
      try {
        const response = await this.http.get(endpoint);
        return response.data;
      } catch (error: any) {
        console.error("❌ Erro ao buscar instâncias:", error.response?.data || error.message);
        throw error;
      }
    }
}