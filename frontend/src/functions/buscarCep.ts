// src/api/Consulta/buscarCep.ts

import axios from 'axios';

/**
 * Busca dados de um CEP na BrasilAPI.
 * @param cep O número do CEP (pode conter máscara)
 */
export const buscarCEP = async (cep: string) => {
  // 1. Limpa o CEP para enviar apenas dígitos
  const cleanedCep = cep.replace(/[^\d]/g, '');

  if (cleanedCep.length !== 8) {
    throw new Error('CEP deve conter 8 dígitos');
  }

  try {
    // 2. Faz a requisição para a BrasilAPI (v2)
    const response = await axios.get(`https://brasilapi.com.br/api/cep/v2/${cleanedCep}`);

    // 3. Retorna os dados em caso de sucesso
    if (response.data) {
      // O JSON da BrasilAPI já corresponde ao que precisamos
      return response.data;
    } else {
      throw new Error('Resposta inesperada da API de CEP.');
    }
  } catch (error: any) {
    console.error('Erro ao buscar o CEP na BrasilAPI:', error);

    // 4. Trata erros específicos da API
    if (error.response && error.response.status === 404) {
      throw new Error('CEP não encontrado na BrasilAPI.');
    }
    
    // Erro genérico
    throw new Error('Erro ao buscar o CEP. Tente novamente.');
  }
};