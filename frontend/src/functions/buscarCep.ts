// src/functions/buscarCep.ts
import axios from 'axios';

/**
 * Busca dados de um CEP na ViaCEP.
 * @param cep O número do CEP (pode conter máscara)
 */
export const buscarCEP = async (cep: string) => {
  const cleanedCep = cep.replace(/[^\d]/g, '');

  if (cleanedCep.length !== 8) {
    throw new Error('CEP deve conter 8 dígitos');
  }

  try {
    const response = await axios.get(`https://viacep.com.br/ws/${cleanedCep}/json/`);

    // A ViaCEP retorna 200 OK mesmo se o CEP não existir, mas com o campo erro: true
    if (response.data.erro) {
      throw new Error('CEP não encontrado.');
    }

    // Normalizamos o retorno para manter a compatibilidade com os componentes existentes
    return {
      street: response.data.logradouro,
      neighborhood: response.data.bairro,
      city: response.data.localidade,
      state: response.data.uf,
    };
  } catch (error: any) {
    console.error('Erro ao buscar o CEP na ViaCEP:', error);
    
    if (error.message === 'CEP não encontrado.') {
      throw error;
    }
    
    throw new Error('Erro ao buscar o CEP. Tente novamente.');
  }
};