import api from '../api';
// A interface está definida no serviço de formulário, então a importamos de lá.
// O ideal a longo prazo seria ter um arquivo de tipos separado (ex: types/FormularioTypes.ts).
export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  rotulo: string;
  tipo: 'texto' | 'numero' | 'data' | 'email' | 'selecao_unica' | 'selecao_multipla';
  obrigatorio: boolean;
  ordem: number;
  opcoes: string[] | null; // Usado para tipos de seleção
}

/**
 * Tipo para os dados de criação de um novo campo de formulário.
 * Omitimos 'id' e 'formulario_id', pois o ID é gerado pelo banco e o 'formulario_id'
 * é passado pela URL da rota de criação.
 */
export type CampoCreationData = Omit<CampoFormularioInterface, 'id' | 'formulario_id'>;

/**
 * Tipo para os dados de atualização de um campo de formulário.
 * Todos os campos são opcionais e não permitimos a troca do formulário ao qual o campo pertence.
 */
export type CampoUpdateData = Partial<CampoCreationData>;


/**
 * Cria um novo campo para um formulário específico.
 * Corresponde à rota: POST /api/formularios/:formularioId/campos [cite: CampoFormularioRoutes.ts]
 * @param formularioId O ID do formulário ao qual o campo pertence.
 * @param data Os dados do novo campo a ser criado.
 * @returns Uma Promise que resolve com o objeto do campo recém-criado.
 */
export const createCampoFormulario = async (
  formularioId: number,
  data: CampoCreationData
): Promise<CampoFormularioInterface> => {
  const response = await api.post(`/formularios/${formularioId}/campos`, data);
  return response.data;
};

/**
 * Busca todos os campos de um formulário específico.
 * Corresponde à rota: GET /api/formularios/:formularioId/campos [cite: CampoFormularioRoutes.ts]
 * @param formularioId O ID do formulário.
 * @returns Uma Promise que resolve com um array de campos do formulário.
 */
export const getCamposByFormularioId = async (
  formularioId: number
): Promise<CampoFormularioInterface[]> => {
  const response = await api.get(`/formularios/${formularioId}/campos`);
  return response.data;
};

/**
 * Atualiza os dados de um campo de formulário existente.
 * Corresponde à rota: PUT /api/campos/:id [cite: CampoFormularioRoutes.ts]
 * @param campoId O ID do campo a ser atualizado.
 * @param data Os dados a serem modificados.
 * @returns Uma Promise que resolve com o objeto do campo atualizado.
 */
export const updateCampoFormulario = async (
  campoId: number,
  data: CampoUpdateData
): Promise<CampoFormularioInterface> => {
  const response = await api.put(`/campos/${campoId}`, data);
  return response.data;
};

/**
 * Deleta um campo de formulário.
 * Corresponde à rota: DELETE /api/campos/:id [cite: CampoFormularioRoutes.ts]
 * @param campoId O ID do campo a ser deletado.
 * @returns Uma Promise que resolve quando a operação é concluída.
 */
export const deleteCampoFormulario = async (campoId: number): Promise<void> => {
  await api.delete(`/campos/${campoId}`);
};
