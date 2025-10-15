import api from '../api';
import { type PermissaoInterface } from '../../types/Permissao/PermissaoInterface';

/**
 * Busca a lista completa de todas as permissões disponíveis no sistema.
 * @returns Uma Promise que resolve com um array de permissões.
 */
export const getPermissoes = async (): Promise<PermissaoInterface[]> => {
  // Faz a chamada GET para o endpoint /permissoes.
  // O token de autenticação é adicionado automaticamente pelo interceptor do Axios.
  const response = await api.get('/permissoes');
  
  // Retorna os dados da resposta, que já vêm tipados.
  return response.data;
};