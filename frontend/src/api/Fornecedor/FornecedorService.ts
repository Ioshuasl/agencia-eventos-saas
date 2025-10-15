import api from '../api';
import { type FornecedorInterface } from '../../types/Fornecedor/FornecedorInterface';

type FornecedorCreationData = Omit<FornecedorInterface, 'id' | 'endereco'>;

export const getFornecedores = async (): Promise<FornecedorInterface[]> => {
  const response = await api.get('/fornecedores');
  return response.data;
};

export const createFornecedor = async (data: FornecedorCreationData): Promise<FornecedorInterface> => {
  const response = await api.post('/fornecedores', data);
  return response.data;
};
// ... (funções para getById, update, delete seguem o mesmo padrão)