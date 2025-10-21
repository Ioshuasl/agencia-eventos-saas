import { toast } from 'react-toastify';

/**
 * Interface para a resposta do ReceitaWS
 * (Os campos são diferentes da BrasilAPI)
 */
export interface ReceitaWsCnpjResponse {
  nome: string;           // Razão Social
  fantasia: string;       // Nome Fantasia
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cep: string;
  municipio: string;      // Cidade
  uf: string;             // Estado
  telefone: string;
  status: string;         // "OK" ou "ERROR"
  message?: string;        // Mensagem de erro
}

// URL do proxy que configuramos no vite.config.ts
const RECEITA_WS_PROXY_URL = '/api/receitaws/v1/cnpj';

/**
 * Consulta um CNPJ no ReceitaWS (via proxy do Vite).
 * @param cnpj O CNPJ (pode conter máscara)
 * @returns Os dados da empresa
 */
export const consultaCnpjApi = async (cnpj: string): Promise<ReceitaWsCnpjResponse> => {
  // 1. Limpa a máscara
  const cleanedCnpj = cnpj.replace(/[^\d]/g, '');

  if (cleanedCnpj.length !== 14) {
    throw new Error('CNPJ deve conter 14 dígitos.');
  }

  // 2. Monta a URL da requisição (apontando para o nosso proxy)
  const url = `${RECEITA_WS_PROXY_URL}/${cleanedCnpj}`;

  // 3. Faz a chamada fetch
  const response = await fetch(url);

  // 4. Trata erros (o ReceitaWS pode retornar 200 OK mesmo com erro)
  const data: ReceitaWsCnpjResponse = await response.json();

  if (!response.ok || data.status === 'ERROR') {
    // Se o status for ERROR, usa a mensagem da API, senão, uma mensagem padrão
    const errorMessage = data.message || 'CNPJ não encontrado ou inválido.';
    toast.warn('O serviço gratuito do ReceitaWS pode ser instável. Tente novamente em alguns segundos.');
    throw new Error(errorMessage);
  }

  // 5. Retorna os dados em caso de sucesso
  return data;
};