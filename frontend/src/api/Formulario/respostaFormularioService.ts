import api from "../api";
import type { RespostaFormularioInterface } from "@/types/Formulario/RespostaFormularioInterface";

/**
 * Interface para uma única resposta individual no payload.
 */
export interface RespostaIndividualPayload {
  campo_id: number;
  resposta: string;
}

/**
 * Interface para o payload completo ao enviar as respostas.
 * (Alinhado com o RespostaFormularioController.ts e RespostaFormularioSchema.ts)
 */
export interface RespostaFormularioPayload {
  dia_trabalho_id: number;
  respostas: RespostaIndividualPayload[];
}

/**
 * Envia as respostas de um formulário preenchido pela promotora para uma diária específica.
 * Rota: POST /api/respostas-formulario
 *
 */
export const submitRespostasFormulario = async (
  data: RespostaFormularioPayload
): Promise<RespostaFormularioInterface[]> => {
  
  // Endpoint corrigido (removido o /bulk)
  const response = await api.post('/respostas-formulario', data);
  console.log(response.data)
  return response.data;
};

/**
 * (Rota do Admin) Busca todas as respostas enviadas para uma diária de trabalho.
 * Rota: GET /api/respostas-formulario/dia/:diaTrabalhoId
 *
 */
export const getRespostasByDiaTrabalho = async (
  diaTrabalhoId: number
): Promise<RespostaFormularioInterface[]> => {
  /* Nota: Esta rota é protegida por 'can('formulario:visualizar_respostas')'
    no backend. 
    Ela só funcionará para o Admin, não para a Promotora.
  */
  const response = await api.get(
    `/respostas-formulario/dia/${diaTrabalhoId}`
  );
  return response.data;
};