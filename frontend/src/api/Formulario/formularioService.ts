import api from '../api';

// --- INTERFACES ATUALIZADAS (com base no JSON) ---

export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  label: string; // <-- Refatorado
  tipo_campo: string; // <-- Refatorado
  obrigatorio: boolean;
  opcoes?: string[] | null; // Assumindo que pode existir
}

export interface FormularioInterface {
  id: number;
  evento_id: number;
  titulo: string;
  descricao: string | null;
  campos: CampoFormularioInterface[]; // JSON mostra que 'campos' sempre vem
}

// --- TIPOS DE PAYLOAD REFATORADOS ---

// Tipo para um campo ao ser criado (sem ID)
type CampoFormularioPayload = {
  label: string;
  tipo_campo: string;
  obrigatorio: boolean;
  opcoes: string[] | null;
  // 'ordem' pode ser adicionada aqui se o backend esperar
};

// Tipo para o payload da API
export type FormularioApiPayload = {
  titulo: string;
  descricao: string | null;
  evento_id: number;
  campos: CampoFormularioPayload[];
};

// --- FUNÇÕES DE API ---
// (Os endpoints e funções permanecem os mesmos da nossa versão anterior,
// mas os tipos de entrada/saída estão corretos agora)

/**
 * Cria um novo formulário associado a um evento.
 */
export const createFormulario = async (data: FormularioApiPayload): Promise<FormularioInterface> => {
  // Assumindo endpoint aninhado
  const response = await api.post(`/eventos/${data.evento_id}/formularios`, data);
  return response.data;
};

/**
 * Atualiza um formulário existente.
 */
export const updateFormulario = async (id: number, data: Partial<FormularioApiPayload>): Promise<FormularioInterface> => {
  const response = await api.put(`/formularios/${id}`, data);
  return response.data;
};

/**
 * Deleta um formulário.
 */
export const deleteFormulario = async (id: number): Promise<void> => {
  await api.delete(`/formularios/${id}`);
};