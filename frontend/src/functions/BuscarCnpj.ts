import axios from 'axios';

// Tipagem do retorno da BrasilAPI baseada no seu JSON
export interface BrasilApiResponse {
  cnpj: string;
  razao_social: string;
  nome_fantasia: string;
  cep: string;
  logradouro: string;
  descricao_tipo_de_logradouro: string; // Ex: "AVENIDA"
  numero: string;
  complemento: string;
  bairro: string;
  municipio: string;
  uf: string;
  ddd_telefone_1: string;
}

export const buscarCNPJ = async (cnpj: string): Promise<BrasilApiResponse> => {
  // Remove caracteres não numéricos para a URL
  const cnpjLimpo = cnpj.replace(/[^\d]/g, '');

  if (cnpjLimpo.length !== 14) {
    throw new Error('Número do CNPJ deve conter 14 caracteres');
  }

  try {
    // Requisição para a BrasilAPI
    const response = await axios.get<BrasilApiResponse>(`https://brasilapi.com.br/api/cnpj/v1/${cnpjLimpo}`);
    
    return response.data;
  } catch (error: any) {
    console.error('Erro ao buscar o CNPJ:', error);
    
    if (error.response?.status === 404) {
       throw new Error('CNPJ não encontrado.');
    }
    
    throw new Error('Erro ao buscar o CNPJ. Verifique sua conexão ou tente novamente.');
  }
};