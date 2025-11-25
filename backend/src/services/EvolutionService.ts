import axios, { AxiosInstance } from "axios";
import fs from "fs/promises";
import path from "path";

// --- Interfaces de Tipagem ---

export interface IMediaOptions {
  mediatype: "image" | "video" | "audio" | "document" | "sticker";
  mimetype: string; // ex: 'application/pdf', 'image/jpeg'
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
  [key: string]: any; // Opções extras
}

export class EvolutionService {
  private baseUrl: string;
  private apiKey: string;
  private instanceName: string;
  private http: AxiosInstance;

  constructor() {
    // Carrega configurações do .env
    this.baseUrl = process.env.EVOLUTION_API_URL || "";
    this.apiKey = process.env.EVOLUTION_API_KEY || "";
    this.instanceName = process.env.EVOLUTION_INSTANCE_NAME || "default";

    // Validação básica de ambiente
    if (!this.baseUrl || !this.apiKey) {
      console.warn("⚠️ [EvolutionService] Variáveis EVOLUTION_API_URL ou EVOLUTION_API_KEY não definidas.");
    }

    // Cria instância do Axios pré-configurada
    this.http = axios.create({
      baseURL: this.baseUrl,
      headers: {
        "Content-Type": "application/json",
        apikey: this.apiKey,
      },
    });
  }

  /**
   * Converte um arquivo local para Base64 (Método Utilitário Interno)
   */
  private async fileToBase64(filePath: string): Promise<string> {
    try {
      const file = await fs.readFile(filePath);
      return file.toString("base64");
    } catch (error) {
      console.error(`❌ [EvolutionService] Erro ao ler arquivo: ${filePath}`, error);
      throw new Error("Falha ao converter arquivo local para Base64.");
    }
  }

  /**
   * Envia mensagem de texto para um ou vários números
   */
  async sendText(
    numeros: string | string[],
    mensagens: string | string[],
    delay: number = 1000 // Delay padrão de 1s para evitar ban
  ): Promise<void> {
    const listaNumeros = Array.isArray(numeros) ? numeros : [numeros];
    const listaMensagens = Array.isArray(mensagens) ? mensagens : [mensagens];
    const endpoint = `/message/sendText/${this.instanceName}`;

    for (const numero of listaNumeros) {
      console.log(`\n📨 [EvolutionService] Enviando texto para: ${numero}`);

      for (let i = 0; i < listaMensagens.length; i++) {
        const text = listaMensagens[i];
        try {
          const response = await this.http.post(endpoint, {
            number: numero,
            text: text,
            delay: delay,
          });
          
          console.log(`   ✔️ Mensagem enviada (${i + 1}/${listaMensagens.length}) para ${numero} - ID: ${response.data?.messageId}`);

          // Delay entre mensagens
          if (i < listaMensagens.length - 1 && delay > 0) {
            await new Promise((resolve) => setTimeout(resolve, delay));
          }
        } catch (error: any) {
          console.error(`   ❌ Erro ao enviar texto para ${numero}:`, error.response?.data || error.message);
          // Não paramos o loop para não prejudicar o envio para outros números, mas você pode optar por dar throw aqui
        }
      }
    }
  }

  /**
   * Envia Mídia (Genérico - URL ou Base64 já pronto)
   */
  async sendMedia(
    numeros: string | string[],
    midia: IMediaOptions,
    delay: number = 0
  ): Promise<void> {
    const listaNumeros = Array.isArray(numeros) ? numeros : [numeros];
    const endpoint = `/message/sendMedia/${this.instanceName}`;

    for (const numero of listaNumeros) {
      console.log(`\n📤 [EvolutionService] Enviando mídia (${midia.mediatype}) para: ${numero}`);

      try {
        const payload = {
            number: numero,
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
        console.log("   🔎 Detalhes:", response.data);

        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));

      } catch (error: any) {
        console.error(`   ❌ Erro ao enviar mídia para ${numero}:`, error.response?.data || error.message);
        throw error; // Repassa o erro para o controller tratar
      }
    }
  }

  /**
   * Envia Arquivo Local (Lê do disco, converte pra Base64 e envia)
   * Útil para PDFs, Imagens, etc gerados no backend.
   */
  async sendLocalFile(
    numeros: string | string[],
    caminhoArquivo: string,
    mimetype: string = "application/pdf", // Padrão PDF
    fileName: string = "documento.pdf",   // Padrão nome
    caption: string = "",
    delay: number = 0
  ): Promise<void> {
    
    // 1. Converte arquivo para Base64
    const base64 = await this.fileToBase64(caminhoArquivo);
    
    // 2. Define o tipo de mídia baseado no mimetype (simplificado)
    let mediaType: IMediaOptions['mediatype'] = "document";
    if (mimetype.startsWith("image/")) mediaType = "image";
    else if (mimetype.startsWith("video/")) mediaType = "video";
    else if (mimetype.startsWith("audio/")) mediaType = "audio";

    // 3. Monta objeto de mídia
    const mediaObject: IMediaOptions = {
      mediatype: mediaType,
      mimetype: mimetype,
      media: base64,
      fileName: fileName,
      caption: caption
    };

    // 4. Reutiliza o método sendMedia
    await this.sendMedia(numeros, mediaObject, delay);
  }

  // --- Gerenciamento de Instâncias ---

  /**
   * Cria uma nova instância na Evolution API
   */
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

  /**
   * Conecta a instância (Gera o QR Code ou conecta sessão existente)
   */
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

  /**
   * Busca todas as instâncias disponíveis
   */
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