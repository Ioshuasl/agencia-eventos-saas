import axios, { AxiosInstance } from "axios";
import fs from "fs/promises";

// --- Interfaces de Tipagem ---

export interface ILocationOptions {
  name: string;      // Nome do local (ex: "Escritório Central")
  address: string;   // Endereço completo
  latitude: number;  // Latitude (ex: -16.686898)
  longitude: number; // Longitude (ex: -49.264794)
}

export interface IGroupCreateOptions {
  subject: string;        // Nome do grupo
  participants: string[]; // Lista de números de telefone
  description?: string;   // Descrição opcional
}

export interface IMediaOptions {
  mediatype: "image" | "video" | "audio" | "document" | "sticker";
  mimetype: string;
  media: string; // Base64 ou URL
  caption?: string;
  fileName?: string;
  linkPreview?: boolean;
}

export interface IPollOptions {
  name: string;
  selectableCount: number;
  values: string[];
}

export interface IListSection {
  title: string;
  rows: {
    title: string;
    description?: string;
    rowId: string;
  }[];
}

export interface IListOptions {
  title: string;
  description: string;
  buttonText: string;
  footerText?: string;
  sections: IListSection[];
}

export interface IButton {
  type: "reply"; // A Evolution suporta outros tipos, mas o padrão é reply
  displayText: string;
  id: string;
}

export interface IButtonOptions {
  title: string;
  description: string;
  footer?: string;
  buttons: IButton[];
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
  private http: AxiosInstance;

  constructor(baseUrl?: string, apiKey?: string) {
    const url = baseUrl || process.env.EVOLUTION_API_URL;
    const key = apiKey || process.env.EVOLUTION_API_KEY;

    if (!url || !key) {
      console.warn("⚠️ [EvolutionService] URL ou API Key não definidas.");
    }

    this.http = axios.create({
      baseURL: url,
      headers: {
        "Content-Type": "application/json",
        apikey: key,
      },
    });
  }

  private formatNumber(numero: string): string {
    // 1. Remove tudo que não for dígito (ex: (62) 9.8888-8888 -> 62988888888)
    let limpo = numero.replace(/\D/g, '');

    // 2. Se tiver 10 ou 11 dígitos (DDD + Numero), assume Brasil e adiciona 55
    // Ex: 62988888888 (11 dígitos) -> 5562988888888
    if (limpo.length === 10 || limpo.length === 11) {
      limpo = `55${limpo}`;
    }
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
    instanceName: string,
    numeros: string | string[],
    mensagens: string | string[],
    delay: number = 1000
  ): Promise<void> {
    const listaNumeros = Array.isArray(numeros) ? numeros : [numeros];
    const listaMensagens = Array.isArray(mensagens) ? mensagens : [mensagens];
    const endpoint = `/message/sendText/${instanceName}`;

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
    instanceName: string,
    numeros: string | string[],
    midia: IMediaOptions,
    delay: number = 0
  ): Promise<void> {
    const listaNumeros = Array.isArray(numeros) ? numeros : [numeros];
    const endpoint = `/message/sendMedia/${instanceName}`;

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

  async sendMediaGroup(
    instanceName: string,
    groupJids: string | string[],
    midia: IMediaOptions,
    delay: number = 0
  ): Promise<void> {
    const listaGrupos = Array.isArray(groupJids) ? groupJids : [groupJids];
    const endpoint = `/message/sendMedia/${instanceName}`;

    for (const jid of listaGrupos) {
      console.log(`\n📤 [EvolutionService] Enviando mídia GRUPO (${midia.mediatype}) para: ${jid}`);

      // Validação básica de JID de grupo
      if (!jid.includes("@g.us")) {
        console.warn(`   ⚠️ O ID '${jid}' não parece ser um grupo válido.`);
      }

      try {
        const payload = {
          number: jid, // NÃO FORMATAR O NÚMERO AQUI
          mediatype: midia.mediatype,
          mimetype: midia.mimetype,
          caption: midia.caption || "",
          media: midia.media,
          fileName: midia.fileName,
          delay: delay
        };

        await this.http.post(endpoint, payload);
        console.log("   ✔️ Mídia em grupo enviada com sucesso!");

        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));

      } catch (error: any) {
        console.error(`   ❌ Erro ao enviar mídia grupo para ${jid}:`, error.response?.data || error.message);
      }
    }
  }

  async sendLocalFile(
    instanceName: string,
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
    await this.sendMedia(instanceName, numeros, mediaObject, delay);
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

  async connectInstance(instanceName: string): Promise<any> {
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
   * Verifica o status da conexão da instância (conectado, desconectado, connecting, etc.)
   * Endpoint: /instance/connectionState/{instance}
   */
  async getConnectionState(instanceName: string): Promise<any> {
    const endpoint = `/instance/connectionState/${instanceName}`;

    try {
      
      const response = await this.http.get(endpoint);
      
      // Geralmente retorna: { instance: { state: 'open' | 'close' | 'connecting' } }
      const state = response.data?.instance?.state || 'desconhecido';

      return response.data;
    } catch (error: any) {
      console.error(`   ❌ Erro ao verificar conexão de ${instanceName}:`, error.response?.data || error.message);
      // Opcional: Se der 404, pode significar que a instância não existe ou está desligada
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

  async sendPoll(
    instanceName: string,
    numeros: string | string[],
    poll: IPollOptions,
    delay: number = 0
  ): Promise<void> {
    const listaNumeros = Array.isArray(numeros) ? numeros : [numeros];
    const endpoint = `/message/sendPoll/${instanceName}`;

    for (const rawNumber of listaNumeros) {
      const numeroFormatado = this.formatNumber(rawNumber);
      try {
        await this.http.post(endpoint, {
          number: numeroFormatado,
          ...poll
        });
        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      } catch (error: any) {
        console.error(`❌ Erro sendPoll para ${numeroFormatado}:`, error.response?.data || error.message);
      }
    }
  }

  async sendList(
    instanceName: string,
    numeros: string | string[],
    list: IListOptions,
    delay: number = 0
  ): Promise<void> {
    const listaNumeros = Array.isArray(numeros) ? numeros : [numeros];
    const endpoint = `/message/sendList/${instanceName}`;

    for (const rawNumber of listaNumeros) {
      const numeroFormatado = this.formatNumber(rawNumber);
      try {
        await this.http.post(endpoint, {
          number: numeroFormatado,
          ...list
        });
        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      } catch (error: any) {
        console.error(`❌ Erro sendList para ${numeroFormatado}:`, error.response?.data || error.message);
      }
    }
  }

  async sendButtons(
    instanceName: string,
    numeros: string | string[],
    buttonData: IButtonOptions,
    delay: number = 0
  ): Promise<void> {
    const listaNumeros = Array.isArray(numeros) ? numeros : [numeros];
    const endpoint = `/message/sendButtons/${instanceName}`;

    for (const rawNumber of listaNumeros) {
      const numeroFormatado = this.formatNumber(rawNumber);
      try {
        await this.http.post(endpoint, {
          number: numeroFormatado,
          ...buttonData
        });
        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      } catch (error: any) {
        console.error(`❌ Erro sendButtons para ${numeroFormatado}:`, error.response?.data || error.message);
      }
    }
  }

  async sendLocation(
    instanceName: string,
    numeros: string | string[],
    location: ILocationOptions,
    delay: number = 0
  ): Promise<void> {
    const listaNumeros = Array.isArray(numeros) ? numeros : [numeros];
    const endpoint = `/message/sendLocation/${instanceName}`;

    for (const rawNumber of listaNumeros) {
      const numeroFormatado = this.formatNumber(rawNumber);

      console.log(`\n📍 [EvolutionService] Enviando localização para: ${numeroFormatado}`);

      try {
        const payload = {
          number: numeroFormatado,
          name: location.name,
          address: location.address,
          latitude: location.latitude,
          longitude: location.longitude,
          delay: delay
        };

        await this.http.post(endpoint, payload);
        console.log("   ✔️ Localização enviada com sucesso!");

        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));

      } catch (error: any) {
        console.error(`   ❌ Erro ao enviar localização para ${numeroFormatado}:`, error.response?.data || error.message);
        // Não lançamos erro (throw) para permitir o envio para os próximos números da lista
      }
    }
  }

  /**
   * Busca informações de um grupo específico pelo JID.
   * Endpoint: /group/findGroupInfos/{instance}
   */
  async findGroupByJid(instanceName: string, groupJid: string): Promise<any> {
    const endpoint = `/group/findGroupInfos/${instanceName}`;
    
    try {
      console.log(`🔍 [EvolutionService] Buscando grupo: ${groupJid}`);
      
      const response = await this.http.get(endpoint, {
        params: {
          groupJid: groupJid
        }
      });

      console.log("   ✔️ Grupo encontrado com sucesso!");
      return response.data;
    } catch (error: any) {
      console.error(`   ❌ Erro ao buscar grupo ${groupJid}:`, error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Lista todos os grupos da instância.
   * Endpoint: /group/fetchAllGroups/{instance}
   * @param getParticipants Se true, retorna também a lista de participantes (pode deixar a requisição mais lenta).
   */
  async fetchAllGroups(instanceName: string, getParticipants: boolean = false): Promise<any> {
    const endpoint = `/group/fetchAllGroups/${instanceName}`;

    try {
      console.log(`kB [EvolutionService] Buscando todos os grupos (Participantes: ${getParticipants})...`);
      
      const response = await this.http.get(endpoint, {
        params: {
          getParticipants: getParticipants
        }
      });

      // O retorno costuma ser um array de grupos
      const count = Array.isArray(response.data) ? response.data.length : 'N/A';
      console.log(`   ✔️ Grupos listados com sucesso! Total: ${count}`);
      
      return response.data;
    } catch (error: any) {
      console.error("   ❌ Erro ao listar grupos:", error.response?.data || error.message);
      throw error;
    }
  }

  async sendTextGroup(
    instanceName: string,
    groupJids: string | string[],
    message: string,
    delay: number = 1000
  ): Promise<void> {
    const listaGrupos = Array.isArray(groupJids) ? groupJids : [groupJids];
    const endpoint = `/message/sendText/${instanceName}`;

    for (const jid of listaGrupos) {
      console.log(`\n🗣️ [EvolutionService] Enviando msg para grupo: ${jid}`);

      // Validação básica para evitar erros bobos
      if (!jid.includes("@g.us")) {
        console.warn(`   ⚠️ O ID '${jid}' não parece ser um grupo (falta @g.us). Tentando enviar mesmo assim...`);
      }

      try {
        const response = await this.http.post(endpoint, {
          number: jid, // Envia o JID "cru", sem formatar
          text: message,
          delay: delay,
        });

        console.log(`   ✔️ Msg Grupo enviada ID: ${response.data?.messageId}`);

        if (delay > 0) {
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      } catch (error: any) {
        console.error(`   ❌ Erro ao enviar para grupo ${jid}:`, error.response?.data || error.message);
      }
    }
  }

  async createGroup(
    instanceName: string,
    options: IGroupCreateOptions
  ): Promise<any> {
    const endpoint = `/group/create/${instanceName}`;

    try {
      console.log(`🔨 [EvolutionService] Criando grupo "${options.subject}"...`);

      // Aplica a formatação em todos os números da lista de participantes
      const participantesFormatados = options.participants.map((numero) => 
        this.formatNumber(numero)
      );

      const payload = {
        subject: options.subject,
        description: options.description || "",
        participants: participantesFormatados
      };

      const response = await this.http.post(endpoint, payload);

      console.log(`   ✅ Grupo criado com sucesso! JID: ${response.data?.groupJid || response.data?.id}`);
      return response.data;
      
    } catch (error: any) {
      console.error(`   ❌ Erro ao criar grupo "${options.subject}":`, error.response?.data || error.message);
      throw error;
    }
  }
}