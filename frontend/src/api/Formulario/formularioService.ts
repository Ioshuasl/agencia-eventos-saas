import api from '../api'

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
 * Interface para representar os dados de um Formulário.
 * A propriedade 'campos' seria populada na rota 'GET /formularios/:id'.
 * (Ajuste os campos conforme seu modelo no banco de dados)
 */
export interface FormularioInterface {
  id: number;
  titulo: string;
  descricao: string | null;
  data_criacao: Date;
  // Este campo pode ou não vir na listagem geral, mas virá na busca por ID
  campos?: CampoFormularioInterface[];
}

/**
 * Tipo para os dados de criação de um novo formulário.
 * Omitimos 'id' e 'data_criacao', pois são gerados pelo backend.
 */
export type FormularioCreationData = Omit<FormularioInterface, 'id' | 'data_criacao' | 'campos'>;

/**
 * Tipo para os dados de atualização de um formulário.
 * Todos os campos são opcionais.
 */
export type FormularioUpdateData = Partial<FormularioCreationData>;


/**
 * Busca a lista de todos os formulários do sistema.
 * Corresponde à rota: GET /api/formularios [cite: FormularioRoutes.ts]
 * @returns Uma Promise que resolve com um array de formulários.
 */
export const getFormularios = async (): Promise<FormularioInterface[]> => {
  const response = await api.get('/formularios');
  return response.data;
};

/**
 * Busca os dados de um formulário específico pelo ID, incluindo seus campos.
 * Corresponde à rota: GET /api/formularios/:id [cite: FormularioRoutes.ts]
 * @param id O ID do formulário.
 * @returns Uma Promise que resolve com o objeto do formulário.
 */
export const getFormularioById = async (id: number): Promise<FormularioInterface> => {
  const response = await api.get(`/formularios/${id}`);
  return response.data;
};

/**
 * Cria um novo formulário no sistema.
 * Corresponde à rota: POST /api/formularios [cite: FormularioRoutes.ts]
 * @param data Os dados do novo formulário (título, descrição).
 * @returns Uma Promise que resolve com o objeto do formulário recém-criado.
 */
export const createFormulario = async (data: FormularioCreationData): Promise<FormularioInterface> => {
  const response = await api.post('/formularios', data);
  return response.data;
};

/**
 * Atualiza os dados de um formulário existente.
 * Corresponde à rota: PUT /api/formularios/:id [cite: FormularioRoutes.ts]
 * @param id O ID do formulário a ser atualizado.
 * @param data Os dados a serem modificados.
 * @returns Uma Promise que resolve com o objeto do formulário atualizado.
 */
export const updateFormulario = async (id: number, data: FormularioUpdateData): Promise<FormularioInterface> => {
  const response = await api.put(`/formularios/${id}`, data);
  return response.data;
};

/**
 * Deleta um formulário do sistema.
 * Corresponde à rota: DELETE /api/formularios/:id [cite: FormularioRoutes.ts]
 * @param id O ID do formulário a ser deletado.
 * @returns Uma Promise que resolve quando a operação é concluída.
 */
export const deleteFormulario = async (id: number): Promise<void> => {
  await api.delete(`/formularios/${id}`);
};
