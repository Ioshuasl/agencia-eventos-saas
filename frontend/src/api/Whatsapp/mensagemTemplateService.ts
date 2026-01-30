import api from '../api';

export interface MensagemTemplate {
  id?: number;
  tipo: string;
  variante: string;
  conteudo: string;
  ativo: boolean;
}

export interface VariableDef {
  key: string;
  label: string;
  example: string;
}

export const getTemplate = async (tipo: string, variante: string = 'padrao'): Promise<MensagemTemplate | null> => {
  const { data } = await api.get(`/templates`, {
    params: { tipo, variante }
  });
  
  // CORREÇÃO: O backend retorna um array (findAll). Precisamos pegar o primeiro item.
  if (Array.isArray(data)) {
      return data.length > 0 ? data[0] : null;
  }
  
  return data;
};

export const saveTemplate = async (template: Partial<MensagemTemplate>): Promise<MensagemTemplate> => {
  const { data } = await api.post(`/templates`, template);
  return data;
};

export const getNotificationVariables = async (): Promise<Record<string, VariableDef[]>> => {
  const { data } = await api.get(`/templates/variables`);
  return data;
};