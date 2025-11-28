import axios, { AxiosError } from "axios";

// 1. Resposta quando precisa ler o QR Code
export interface EvolutionQRCodeResponse {
  pairingCode?: string;
  code?: string;
  base64?: string; 
  count?: number;
}

// 2. Resposta quando JÁ ESTÁ CONECTADA (O JSON que você mandou)
export interface EvolutionConnectedResponse {
  instance: {
    instanceName: string;
    state: string; // ex: 'open', 'close', 'connecting'
  }
}

// 3. Unimos os dois tipos
export type EvolutionConnectionResult = EvolutionQRCodeResponse | EvolutionConnectedResponse;

export interface EvolutionConnectionParams {
  serverUrl: string;
  instanceName: string;
  apikey: string;
}

export async function connectInstance(
  params: EvolutionConnectionParams
): Promise<EvolutionConnectionResult | null> {
  const { serverUrl, instanceName, apikey } = params;

  // Validações básicas
  if (!serverUrl || !serverUrl.startsWith("http")) {
    console.error("❌ URL do servidor inválida.");
    return null;
  }
  if (!instanceName || !apikey) return null;

  // Encode para garantir que espaços virem %20
  const safeName = encodeURIComponent(instanceName);
  const endpoint = `${serverUrl}/instance/connect/${safeName}`;

  try {
    const response = await axios.get<EvolutionConnectionResult>(endpoint, {
      headers: {
        "apikey": apikey,
        "Content-Type": "application/json",
      },
    });

    return response.data;

  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      console.error("❌ Erro API:", axiosError.response?.data || axiosError.message);
    }
    return null;
  }
}