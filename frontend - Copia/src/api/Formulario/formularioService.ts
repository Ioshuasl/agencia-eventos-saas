import api from '../api';
// Importa as interfaces de resposta da API
import { type FormularioInterface } from '@/types/Formulario/FormularioInterface';

// --- TIPOS DE PAYLOAD (Para Envio) ---

// Tipo para um campo ao ser criado/atualizado
// (Baseado no tipo 'CampoPayload' do FormularioController.ts)
type CampoFormularioPayload = {
  id?: number; // Opcional, para sincronização
  label: string;
  tipo_campo: string;
  obrigatorio: boolean;
  opcoes: string[] | null;
  ordem?: number; // 'ordem' é esperado pela lógica de criação no backend
};

/**
 * Payload para CRIAR um formulário.
 * (Baseado no tipo 'FormularioCompletoCreation' do FormularioController.ts)
 */
export type FormularioCreateApiPayload = {
  titulo: string;
  descricao: string | null;
  evento_id: number;
  campos: Omit<CampoFormularioPayload, 'id'>[]; // Na criação, não envia 'id'
};

/**
 * Payload para ATUALIZAR um formulário.
 * (Baseado no tipo 'FormularioCompletoUpdate' do FormularioController.ts)
 * O controller do backend suporta a sincronização de campos.
 */
export type FormularioUpdateApiPayload = {
  titulo?: string;
  descricao?: string | null;
  campos?: CampoFormularioPayload[]; // Envia 'id' para campos existentes
};


// --- FUNÇÕES DE API ---

/**
 * Cria um novo formulário associado a um evento.
 * Rota: POST /formularios
 */
export const createFormulario = async (data: FormularioCreateApiPayload): Promise<FormularioInterface> => {
  // Corrigido: Rota baseada em FormularioRoutes.ts
  const response = await api.post('/formularios', data); 
  return response.data;
};

/**
 * Atualiza um formulário existente.
 * Rota: PUT /formularios/:id
 */
export const updateFormulario = async (id: number, data: FormularioUpdateApiPayload): Promise<FormularioInterface> => {
  // Rota está correta
  // O payload 'data' permite o envio de 'campos' para sincronização,
  // conforme a lógica do FormularioController.ts
  const response = await api.put(`/formularios/${id}`, data);
  return response.data;
};

/**
 * Deleta um formulário.
 * Rota: DELETE /formularios/:id
 */
export const deleteFormulario = async (id: number): Promise<void> => {
  // Rota está correta
  await api.delete(`/formularios/${id}`);
};