import api from '../api';
import type { PromotoraInterface } from '../../types/Promotora/PromotoraInterface';
import type { EnderecoInterface } from '../../types/Endereco/EnderecoInterface';
import type { AuthResponse } from '@/types/Auth/AuthInterface';
import type { LoginFormData } from '@/types/Auth/AuthInterface';
import type { PromotoraFormData } from '../../schemas/PromotoraSchema';
import type { EventoInterface } from '@/types/Evento/EventoInterface';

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
export type PromotoraUpdateData = Partial<Omit<PromotoraInterface, 'id' | 'endereco' | 'experiencias'> & {
  senha?: string;
  endereco?: Partial<Omit<EnderecoInterface, 'id'>>;
  experiências?: ExperienciaPayload[];
}>;

// ======================================================
// NOVAS FUNÇÕES DE UPLOAD DE FOTO
// ======================================================

/** Tipo de resposta do upload de foto */
export type FotoUploadResponse = {
  promotora: PromotoraInterface;
  newFotoUrl: string;
}

/**
 * [PROMOTORA LOGADA] Faz o upload da foto de perfil para a promotora logada.
 * Usado na página de Auto-Cadastro (após o login) e no Perfil da Promotora.
 * Rota: POST /api/promotora/minha-foto
 */
export const uploadFotoPromotora = async (file: File): Promise<FotoUploadResponse> => {
  const formData = new FormData();
  formData.append('foto', file); // A chave 'foto' deve bater com a do backend

  const response = await api.post<FotoUploadResponse>(
    '/promotora/minha-foto', 
    formData, 
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return response.data;
};

/**
 * [ADMIN] Faz o upload ou substitui a foto de uma promotora específica.
 * Usado pelo Admin no PromotoraFormModal.
 * Rota: POST /api/admin/promotoras/:id/foto (Exemplo, crie esta rota no backend)
 */
export const adminUploadFotoPromotora = async (promotoraId: number, file: File): Promise<FotoUploadResponse> => {
  const formData = new FormData();
  formData.append('foto', file);

  // Certifique-se de que esta rota exista no seu backend
  const response = await api.post<FotoUploadResponse>(
    `/admin/promotoras/${promotoraId}/foto`, 
    formData, 
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return response.data;
};

// ======================================================
// FUNÇÕES CRUD EXISTENTES
// ======================================================

/**
 * Busca a lista de todas as promotoras do sistema.
 */
export const getPromotoras = async (): Promise<PromotoraInterface[]> => {
  const response = await api.get('/promotoras');
  return response.data;
};

/**
 * Busca os dados de uma promotora específica pelo ID.
 */
export const getPromotoraById = async (id: number): Promise<PromotoraInterface> => {
  const response = await api.get(`/promotoras/${id}`);
  console.log(response.data)
  return response.data;
};

/**
 * Cria uma nova promotora no sistema (APENAS DADOS DE TEXTO).
 * (O schema Zod já inclui data_nascimento)
 */
export const createPromotora = async (data: PromotoraFormData): Promise<PromotoraInterface> => {
  if (!data.senha) { 
    throw new Error("Senha é obrigatória para criar promotora.");
  }
  const response = await api.post('/promotoras', data);
  return response.data;
};

/**
 * Atualiza os dados de uma promotora existente (APENAS DADOS DE TEXTO).
 */
export const updatePromotora = async (id: number, data: Partial<PromotoraFormData>): Promise<PromotoraInterface> => {
  if (data.senha === '') {
    delete data.senha;
  }
  const response = await api.put(`/promotoras/${id}`, data);
  return response.data;
};

/**
 * Deleta uma promotora do sistema.
 */
export const deletePromotora = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/promotoras/${id}`);
  return response.data;
};

/**
 * Faz a chamada de login para a API de promotoras.
 */
export const loginPromotoraService = async (data: LoginFormData): Promise<AuthResponse> => {
  const payload = { username: data.login, senha: data.senha };
  const response = await api.post<AuthResponse>('/promotoras/login', payload);
  return response.data;
};

/**
 * Permite que uma promotora se cadastre (rota pública - APENAS DADOS DE TEXTO).
 */
export const autoCadastroPromotora = async (data: PromotoraFormData): Promise<PromotoraInterface> => {
  const response = await api.post('/promotoras/cadastrar', data);
  return response.data;
};

/**
 * Busca os eventos da promotora logada.
 */
export const getMeusEventos = async (): Promise<EventoInterface[]> => {
  const response = await api.get('/promotora/meus-eventos');
  return response.data;
};

/**
 * Busca a lista simplificada de promotoras (ID e Nome).
 */
export const getPromotorasList = async (): Promise<PromotoraListItem[]> => {
  const response = await api.get('/promotoras/list');
  return response.data;
};