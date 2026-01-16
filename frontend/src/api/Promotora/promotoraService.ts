import api from '../api';
import type { PromotoraInterface, PromotoraFotoInterface } from '../../types/Promotora/PromotoraInterface';
import type { EnderecoInterface } from '../../types/Endereco/EnderecoInterface';
import type { AuthResponse } from '@/types/Auth/AuthInterface';
import type { LoginFormData } from '@/types/Auth/AuthInterface';
import type { PromotoraFormData } from '../../schemas/PromotoraSchema';
import type { EventoInterface } from '@/types/Evento/EventoInterface';
import type { PromotoraStatusAlocacaoEnum } from '@/enum/PromotoraStatusAlocacaoEnum';
import { TipoFotoEnum } from '@/enum/TipoFotoEnum';

// Tipo para os dados de criação
type ExperienciaPayload = {
  experiencia_id: number;
  tempo_em_meses?: number | null;
}
export type PromotoraListItem = Pick<PromotoraInterface, 'id' | 'nome'>;
export type PromotoraCreationData = Omit<PromotoraInterface, 'id' | 'endereco' | 'experiencias'> & {
  senha?: string;
  endereco: Omit<EnderecoInterface, 'id'>;
  experiencias?: ExperienciaPayload[];
};

/** Tipo de resposta do upload de foto de perfil */
export type FotoUploadResponse = {
  promotora: PromotoraInterface;
  newFotoUrl: string;
}

/** Tipo de resposta do upload de galeria */
export type GaleriaUploadResponse = {
  success: boolean;
  message: string;
  fotos: PromotoraFotoInterface[];
}

export interface PromotoraFilterParams {
  page?: number;
  limit?: number;
  search?: string; 
  cidade?: string;
  estado?: string;
  situacao?: string;
  perfilId?: string;
}

export interface PromotoraPaginatedResponse {
  data: PromotoraInterface[];
  meta: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    itemsPerPage: number;
  }
}

// --- FUNÇÃO AUXILIAR DE DOWNLOAD (Privada) ---
const handleBlobDownload = (blobData: Blob, fallbackName: string) => {
  const url = window.URL.createObjectURL(new Blob([blobData]));
  const link = document.createElement('a');
  link.href = url;
  // Tenta inferir extensão pelo tipo se não vier no nome
  link.setAttribute('download', fallbackName); 
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// --- FOTO DE PERFIL ---

export const uploadFotoPromotora = async (file: File): Promise<FotoUploadResponse> => {
  const formData = new FormData();
  formData.append('foto', file); 

  const response = await api.post<FotoUploadResponse>(
    '/promotora/minha-foto', 
    formData, 
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return response.data;
};

export const adminUploadFotoPromotora = async (promotoraId: number, file: File): Promise<FotoUploadResponse> => {
  const formData = new FormData();
  formData.append('foto', file);

  const response = await api.post<FotoUploadResponse>(
    `/admin/promotoras/${promotoraId}/foto`, 
    formData, 
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return response.data;
};

// [NOVO] Download Foto Perfil (Admin)
export const adminDownloadFotoPerfil = async (promotoraId: number, nomePromotora: string) => {
  const response = await api.get(`/admin/promotoras/${promotoraId}/foto/download`, {
    responseType: 'blob' // Importante para arquivos binários
  });
  // O backend manda o content-type correto
  const ext = response.headers['content-type']?.split('/')[1] || 'jpg';
  const filename = `perfil-${nomePromotora.replace(/\s+/g, '_')}.${ext}`;
  handleBlobDownload(response.data, filename);
};

// --- GALERIA DE FOTOS ---

export const adminUploadGaleria = async (promotoraId: number, files: File[], tipo: TipoFotoEnum): Promise<GaleriaUploadResponse> => {
  const formData = new FormData();
  files.forEach(file => {
    formData.append('fotos', file); 
  });

  const rotaTipo = tipo === TipoFotoEnum.ROSTO ? 'rosto' : 'corpo';
  
  const response = await api.post<GaleriaUploadResponse>(
    `/admin/promotoras/${promotoraId}/fotos/${rotaTipo}`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return response.data;
};

export const selfUploadGaleria = async (files: File[], tipo: TipoFotoEnum): Promise<GaleriaUploadResponse> => {
  const formData = new FormData();
  files.forEach(file => {
    formData.append('fotos', file);
  });

  const rotaTipo = tipo === TipoFotoEnum.ROSTO ? 'rosto' : 'corpo';

  const response = await api.post<GaleriaUploadResponse>(
    `/promotora/minhas-fotos/${rotaTipo}`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return response.data;
};

export const adminDeleteFotoGaleria = async (promotoraId: number, fotoId: number) => {
  const response = await api.delete(`/admin/promotoras/${promotoraId}/fotos/${fotoId}`);
  return response.data;
};

export const selfDeleteFotoGaleria = async (fotoId: number) => {
  const response = await api.delete(`/promotora/minhas-fotos/${fotoId}`);
  return response.data;
};

// [NOVO] Download Foto Individual Galeria
export const adminDownloadFotoGaleria = async (fotoId: number) => {
  const response = await api.get(`/admin/fotos-promotora/${fotoId}/download`, {
    responseType: 'blob'
  });
  // Nome genérico, o backend pode mandar header content-disposition se configurado, 
  // mas aqui garantimos o download com um nome base.
  const ext = response.headers['content-type']?.split('/')[1] || 'jpg';
  handleBlobDownload(response.data, `foto-galeria-${fotoId}.${ext}`);
};

// [NOVO] Download ZIP Galeria
export const adminDownloadGaleriaZip = async (promotoraId: number, nomePromotora: string, tipo?: TipoFotoEnum) => {
  const params = tipo ? { tipo } : {};
  const response = await api.get(`/admin/promotoras/${promotoraId}/fotos/download-zip`, {
    params,
    responseType: 'blob'
  });
  
  const sulfixo = tipo ? `-${tipo.toLowerCase()}` : '-completa';
  const filename = `${nomePromotora.replace(/\s+/g, '_')}-galeria${sulfixo}.zip`;
  
  handleBlobDownload(response.data, filename);
};

// --- CRUD PADRÃO ---

export const getPromotoras = async (filters?: PromotoraFilterParams): Promise<PromotoraPaginatedResponse> => {
  const response = await api.get<PromotoraPaginatedResponse>('/promotoras', {
    params: filters
  });
  return response.data;
};

export const getPromotoraById = async (id: number): Promise<PromotoraInterface> => {
  const response = await api.get(`/promotoras/${id}`);
  return response.data;
};

export const createPromotora = async (data: PromotoraFormData): Promise<PromotoraInterface> => {
  if (!data.senha) throw new Error("Senha é obrigatória para criar promotora.");
  const response = await api.post('/promotoras', data);
  return response.data;
};

export const updatePromotora = async (id: number, data: Partial<PromotoraFormData>): Promise<PromotoraInterface> => {
  if (data.senha === '') delete data.senha;
  const response = await api.put(`/promotoras/${id}`, data);
  return response.data;
};

export const deletePromotora = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/promotoras/${id}`);
  return response.data;
};

export const loginPromotoraService = async (data: LoginFormData): Promise<AuthResponse> => {
  const payload = { 
    identificador: data.login, 
    senha: data.senha 
  };
  const response = await api.post<AuthResponse>('/promotoras/login', payload);
  return response.data;
};

export const autoCadastroPromotora = async (data: PromotoraFormData): Promise<PromotoraInterface> => {
  const response = await api.post('/promotoras/cadastrar', data);
  return response.data;
};

export const getMeusEventos = async (): Promise<EventoInterface[]> => {
  const response = await api.get('/promotora/meus-eventos');
  console.log(response.data);
  return response.data;
};

export const getPromotorasList = async (): Promise<PromotoraListItem[]> => {
  const response = await api.get('/promotoras/list');
  return response.data;
};

export const responderConvite = async (
  eventoId: number, 
  status: PromotoraStatusAlocacaoEnum.CONFIRMED | PromotoraStatusAlocacaoEnum.NOT_CONFIRMED
) => {
  const response = await api.put(`/promotora/eventos/${eventoId}/responder`, { status });
  return response.data;
};