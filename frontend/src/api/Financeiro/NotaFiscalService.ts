// src/services/Financeiro/NotaFiscalService.ts

import type { NotaFiscalFormData } from "@/schemas/NotaFiscalSchemas";
import type { NotaFiscalFilters, NotaFiscalInterface } from "@/types/Financeiro/NotaFiscalInterface";
import api from "../api";


class NotaFiscalService {
  private readonly baseUrl = '/notas-fiscais';

  /**
   * Converte o objeto de dados em FormData para suportar upload de arquivos.
   */
  private toFormData(data: NotaFiscalFormData): FormData {
    const formData = new FormData();

    Object.entries(data).forEach(([key, value]) => {
      // Se for nulo ou undefined, não envia (ou envia vazio dependendo da regra do back)
      if (value === null || value === undefined || value === '') return;

      if (key === 'arquivo') {
        // Só anexa se for um arquivo novo (File object). 
        // Se for string (URL antiga), o backend ignora ou gerenciamos de outra forma.
        if (value instanceof File) {
          formData.append('arquivo', value);
        }
      } else if (key === 'data_emissao' && value instanceof Date) {
        // Formata data para YYYY-MM-DD se necessário, ou envia ISO
        formData.append(key, value.toISOString().split('T')[0]);
      } else {
        // Converte números e outros para string
        formData.append(key, String(value));
      }
    });

    return formData;
  }

  async getAll(filters?: NotaFiscalFilters): Promise<NotaFiscalInterface[]> {
    // Limpa filtros undefined/vazios
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, String(value));
      });
    }

    const response = await api.get(this.baseUrl, { params });
    return response.data;
  }

  async getById(id: number): Promise<NotaFiscalInterface> {
    const response = await api.get(`${this.baseUrl}/${id}`);
    return response.data;
  }

  async create(data: NotaFiscalFormData): Promise<NotaFiscalInterface> {
    const formData = this.toFormData(data);
    
    const response = await api.post(this.baseUrl, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  async update(id: number, data: NotaFiscalFormData): Promise<NotaFiscalInterface> {
    const formData = this.toFormData(data);

    const response = await api.put(`${this.baseUrl}/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  async delete(id: number): Promise<void> {
    await api.delete(`${this.baseUrl}/${id}`);
  }
}

export default new NotaFiscalService();