import axios from 'axios';

export const buscarCNPJ = async (cnpj: string) => {
  if (cnpj.length != 14) {
    throw new Error('Número do CNPJ deve conter 14 caracteres')
  }
  try {
    // Fazendo a requisição para uma API pública (exemplo: ReceitaWS)
    const response = await axios.get(`https://www.receitaws.com.br/v1/cnpj/${cnpj}`);

    console.log(response)
    
    // Verificando se a resposta contém dados
    if (response.data && response.data.status !== 'ERROR') {
      // Retorna os dados do CNPJ
      return response.data;
    } else {
      throw new Error('CNPJ não encontrado ou inválido.');
    }
  } catch (error) {
    console.error('Erro ao buscar o CNPJ:', error);
    throw new Error('Erro ao buscar o CNPJ. Tente novamente.');
  }
};
