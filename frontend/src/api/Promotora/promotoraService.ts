import api from '../api';
import type { PromotoraInterface } from '../../types/Promotora/PromotoraInterface';
import type { EnderecoInterface } from '../../types/Endereco/EnderecoInterface';
import type { AuthResponse } from '@/types/Auth/AuthInterface';
import type { LoginFormData } from '@/types/Auth/AuthInterface';
import type { PromotoraFormData } from '../../schemas/PromotoraSchema';
import type { EventoInterface } from '@/types/Evento/EventoInterface';

// Tipo para os dados de criação, incluindo endereço e experiências
// Omitimos 'id' e as propriedades opcionais que vêm na resposta
type ExperienciaPayload = {
  experiencia_id: number;
  tempo_em_meses?: number | null;
}

/** Tipo simplificado para listas (dropdowns). */
export type PromotoraListItem = Pick<PromotoraInterface, 'id' | 'nome'>;

export type PromotoraCreationData = Omit<PromotoraInterface, 'id' | 'endereco' | 'experiencias'> & {
  senha?: string; // Obrigatória na criação
  endereco: Omit<EnderecoInterface, 'id'>;
  experiencias?: ExperienciaPayload[];
};

// Tipo para os dados de atualização (tudo opcional)
export type PromotoraUpdateData = Partial<Omit<PromotoraInterface, 'id' | 'endereco' | 'experiencias'> & {
  senha?: string;
  endereco?: Partial<Omit<EnderecoInterface, 'id'>>;
  experiências?: ExperienciaPayload[];
}>;

/**
 * Busca a lista de todas as promotoras do sistema.
 * Requer autenticação e permissão 'promotora:listar'.
 * @returns Uma Promise que resolve com um array de promotoras.
 */
export const getPromotoras = async (): Promise<PromotoraInterface[]> => {
  const response = await api.get('/promotoras');
  return response.data;
};

/**
 * Busca os dados de uma promotora específica pelo ID, incluindo endereço, experiências e avaliações.
 * Requer autenticação e permissão 'promotora:visualizar'.
 * @param id O ID da promotora.
 * @returns Uma Promise que resolve com o objeto da promotora.
 */
export const getPromotoraById = async (id: number): Promise<PromotoraInterface> => {
  const response = await api.get(`/promotoras/${id}`);
  return response.data;
};

/**
 * Cria uma nova promotora no sistema, incluindo endereço e experiências.
 * Requer autenticação e permissão 'promotora:criar'.
 * @param data Os dados da nova promotora.
 * @returns Uma Promise que resolve com o objeto da promotora recém-criada.
 */
export const createPromotora = async (data: PromotoraFormData): Promise<PromotoraInterface> => {
  // A lógica de checagem de senha continua válida
  if (!data.senha) { 
    throw new Error("Senha é obrigatória para criar promotora.");
  }
  const response = await api.post('/promotoras', data);
  return response.data;
};

/**
 * Atualiza os dados de uma promotora existente.
 * Requer autenticação e permissão 'promotora:editar'.
 * @param id O ID da promotora a ser atualizada.
 * @param data Os dados a serem modificados.
 * @returns Uma Promise que resolve com o objeto da promotora atualizada.
 */
export const updatePromotora = async (id: number, data: Partial<PromotoraFormData>): Promise<PromotoraInterface> => {
  // Se a senha for uma string vazia, não envie para o backend
  if (data.senha === '') {
    delete data.senha;
  }
  const response = await api.put(`/promotoras/${id}`, data);
  return response.data;
};

/**
 * Deleta uma promotora do sistema.
 * Requer autenticação e permissão 'promotora:deletar'.
 * @param id O ID da promotora a ser deletada.
 * @returns Uma Promise que resolve com uma mensagem de sucesso.
 */
export const deletePromotora = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/promotoras/${id}`);
  return response.data;
};

/**
 * Faz a chamada de login para a API de promotoras.
 * @param data Os dados do formulário de login (username e senha).
 * @returns Uma Promise que resolve com a resposta da API (token e dados da promotora).
 */
export const loginPromotoraService = async (data: LoginFormData): Promise<AuthResponse> => {
  const payload = { username: data.login, senha: data.senha };
  const response = await api.post<AuthResponse>('/promotoras/login', payload);
  return response.data;
};

/**
 * Permite que uma promotora se cadastre (rota pública).
 * Rota: POST /api/promotoras/cadastrar
 * @param data Os dados completos do formulário de auto-cadastro.
 * @returns Uma Promise que resolve com o objeto da promotora recém-criada.
 */
export const autoCadastroPromotora = async (data: PromotoraFormData): Promise<PromotoraInterface> => {
  // Nesta rota, o schema Zod já deve garantir a senha.
  // A API /promotoras/cadastrar é pública e não precisa de token.
  const response = await api.post('/promotoras/cadastrar', data);
  return response.data;
};

/**
 * Busca os eventos da promotora logada.
 * Rota: GET /api/promotora/meus-eventos
 * Requer autenticação como promotora.
 * @returns Uma Promise que resolve com um array de eventos.
 */
export const getMeusEventos = async (): Promise<EventoInterface[]> => {
  const response = await api.get('/promotora/meus-eventos');
  return response.data;
};

/**
 * Busca a lista simplificada de promotoras (ID e Nome).
 * Rota: GET /api/promotoras/list
 */
export const getPromotorasList = async (): Promise<PromotoraListItem[]> => {
  const response = await api.get('/promotoras/list');
  return response.data;
};