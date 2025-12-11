import api from "../api";
import type { AjusteDiariaInterface, AjusteDiariaCreationData } from "@/types/AjusteDiaria/AjusteDiariaInterface";

/**
 * Cria um novo ajuste (gasto ou desconto).
 * Usa FormData para suportar upload de comprovante.
 */
export const createAjuste = async (
  dia_trabalho_id: number,
  data: AjusteDiariaCreationData
): Promise<AjusteDiariaInterface> => {
  
  const formData = new FormData();
  
  formData.append('tipo', data.tipo);
  formData.append('descricao', data.descricao);
  formData.append('valor', String(data.valor));

  if (data.comprovante) {
    formData.append('comprovante', data.comprovante);
  }

  const response = await api.post(`/ajustes-diaria/dia/${dia_trabalho_id}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const getAjustesByDia = async (
  dia_trabalho_id: number
): Promise<AjusteDiariaInterface[]> => {
  const response = await api.get(`/ajustes-diaria/dia/${dia_trabalho_id}`);
  return response.data;
};

export const deleteAjuste = async (
  ajuste_id: number
): Promise<{ message: string }> => {
  const response = await api.delete(`/ajustes-diaria/${ajuste_id}`);
  return response.data;
};