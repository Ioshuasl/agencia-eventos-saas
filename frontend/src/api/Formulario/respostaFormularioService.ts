// services/respostaFormularioService.ts

import api from "../api";
import type { RespostaFormularioInterface } from "@/types/Formulario/RespostaFormularioInterface";
/**
 * Interface para uma única resposta individual no payload.
 * (Alinhado com o 'RespostaPayload' do RespostaFormularioController.ts)
 */
export interface RespostaIndividualPayload {
  campo_id: number;
  resposta: string;
}

/**
 * Interface para o payload completo ao enviar as respostas.
 * (Alinhado com o 'BulkRespostasPayload' do RespostaFormularioController.ts)
 */
export interface RespostaFormularioPayload {
  dia_trabalho_id: number; // <-- ALTERADO (era formulario_id e evento_id)
  respostas: RespostaIndividualPayload[];
}

/**
 * Envia as respostas de um formulário preenchido pela promotora para uma diária específica.
 * Rota: POST /api/respostas-formulario/bulk
 * (Baseado no RespostaFormularioController.createBulkRespostas)
 */
export const submitRespostasFormulario = async (
  data: RespostaFormularioPayload
): Promise<RespostaFormularioInterface[]> => { // Retorna um array de respostas
  
  // Endpoint atualizado para 'bulk' (baseado no controller)
  const response = await api.post('/respostas-formulario/bulk', data); 
  return response.data;
};

/**
 * Busca todas as respostas enviadas para uma diária de trabalho específica.
 * Rota: GET /api/respostas-formulario/dia/:diaTrabalhoId
 * (Baseado no RespostaFormularioController.findRespostasByDiaTrabalho)
 */
export const getRespostasByDiaTrabalho = async (
  diaTrabalhoId: number
): Promise<RespostaFormularioInterface[]> => {
  // Rota atualizada para buscar pela diária
  const response = await api.get(
    `/respostas-formulario/dia/${diaTrabalhoId}`
  );
  return response.data;
};