// services/formularioService.ts

import type { MomentoEnum } from '@/enum/MomentoEnum';
import api from '../api';
import { type FormularioInterface } from '@/types/Formulario/FormularioInterface';

// --- TIPOS DE PAYLOAD (Para Envio) ---

type CampoFormularioPayload = {
  id?: number; 
  label: string;
  tipo_campo: string;
  obrigatorio: boolean;
  opcoes: string[] | null;
  ordem?: number;
  momento_preenchimento?: MomentoEnum[];
  
};

export type FormularioCreateApiPayload = {
  tipo_evento_id: number;
  campos: Omit<CampoFormularioPayload, 'id'>[];
};

export type FormularioUpdateApiPayload = {
  campos?: CampoFormularioPayload[];
};


// --- FUNÇÕES DE API ---

// --- (INÍCIO DA REFATORAÇÃO) ---
// ADICIONADO: Funções para buscar dados

/**
 * Busca a lista de todos os formulários (templates).
 * Rota: GET /formularios
 */
export const getFormularios = async (): Promise<FormularioInterface[]> => {
  const response = await api.get('/formularios');
  console.log(response.data)
  return response.data;
};

/**
 * Busca um formulário específico pelo ID, com todos os detalhes.
 * Rota: GET /formularios/:id
 */
export const getFormularioById = async (id: number): Promise<FormularioInterface> => {
  const response = await api.get(`/formularios/${id}`);
  console.log(response.data)
  return response.data;
};

export const getFormulariosPorEvento = async (eventoId: number): Promise<FormularioInterface[]> => {
  // Nota: O backend pode retornar 404 se não houver formulários, 
  // então é bom tratar isso no componente ou garantir que o backend retorne [] (array vazio).
  // Na nossa implementação do controller, fizemos retornar array vazio se não tiver tipo, 
  // mas array preenchido se achar.
  const response = await api.get(`/formularios/evento/${eventoId}`);
  return response.data;
};
// --- (FIM DA REFATORAÇÃO) ---


/**
 * Cria um novo formulário associado a um Tipo de Evento.
 * Rota: POST /formularios
 */
export const createFormulario = async (data: FormularioCreateApiPayload): Promise<FormularioInterface> => {
  const response = await api.post('/formularios', data); 
  return response.data;
};

/**
 * Atualiza um formulário existente.
 * Rota: PUT /formularios/:id
 */
export const updateFormulario = async (id: number, data: FormularioUpdateApiPayload): Promise<FormularioInterface> => {
  const response = await api.put(`/formularios/${id}`, data);
  return response.data;
};

/**
 * Deleta um formulário.
 * Rota: DELETE /formularios/:id
 */
export const deleteFormulario = async (id: number): Promise<{ message: string }> => { // <-- Corrigido o tipo de retorno
  const response = await api.delete(`/formularios/${id}`);
  return response.data; // O backend geralmente retorna { message: "..." }
};