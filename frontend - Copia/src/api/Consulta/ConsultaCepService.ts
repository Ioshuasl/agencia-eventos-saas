export interface ViaCepResponse {
  logradouro: string;
  complemento: string;
  bairro: string;
  localidade: string; 
  uf: string;
  cep: string;
  erro?: boolean; 
}

// URL do proxy que configuramos no vite.config.ts
const VIACEP_PROXY_URL = '/api/viacep/ws'; // O caminho da API do ViaCEP é /ws

/**
 * Consulta um CEP no ViaCEP (via proxy do Vite).
 * @param cep O CEP (pode conter máscara)
 * @returns Os dados do endereço
 */
export const consultaCepApi = async (cep: string): Promise<ViaCepResponse> => {
  // 1. Limpa a máscara
  const cleanedCep = cep.replace(/[^\d]/g, '');

  if (cleanedCep.length !== 8) {
    throw new Error('CEP deve conter 8 dígitos.');
  }

  // 2. Monta a URL da requisição (ex: /api/viacep/ws/01001000/json/)
  const url = `${VIACEP_PROXY_URL}/${cleanedCep}/json/`;

  // 3. Faz a chamada fetch
  const response = await fetch(url);
  const data: ViaCepResponse = await response.json();

  // 4. Trata erros (ViaCEP retorna 200 OK com 'erro: true')
  if (!response.ok || data.erro) {
    throw new Error('CEP não encontrado ou inválido.');
  }

  // 5. Retorna os dados
  return data;
};