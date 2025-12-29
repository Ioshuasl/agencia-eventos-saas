import api from '../api'; // Mantendo o padrão do seu FornecedorService

/**
 * Interface base para a Categoria de Fornecedor
 * Alinhada com o CategoriaFornecedorInterface do Backend
 */
export interface CategoriaFornecedor {
  id: number;
  nome: string;
}

/**
 * Tipo para criação e edição (omitindo o ID)
 */
export type CategoriaFornecedorFormData = {
  nome: string;
};

/**
 * Busca todas as categorias de fornecedores.
 * Rota: GET /categorias-fornecedor
 */
export const getCategorias = async (): Promise<CategoriaFornecedor[]> => {
  const response = await api.get<CategoriaFornecedor[]>('/categorias-fornecedor');
  return response.data;
};

/**
 * Busca uma categoria específica pelo ID.
 * Rota: GET /categorias-fornecedor/:id
 */
export const getCategoriaById = async (id: number): Promise<CategoriaFornecedor> => {
  const response = await api.get<CategoriaFornecedor>(`/categorias-fornecedor/${id}`);
  return response.data;
};

/**
 * Cria uma nova categoria.
 * Rota: POST /categorias-fornecedor
 */
export const createCategoria = async (data: CategoriaFornecedorFormData): Promise<CategoriaFornecedor> => {
  const response = await api.post<CategoriaFornecedor>('/categorias-fornecedor', data);
  return response.data;
};

/**
 * Atualiza o nome de uma categoria existente.
 * Rota: PUT /categorias-fornecedor/:id
 */
export const updateCategoria = async (id: number, data: CategoriaFornecedorFormData): Promise<CategoriaFornecedor> => {
  const response = await api.put<CategoriaFornecedor>(`/categorias-fornecedor/${id}`, data);
  return response.data;
};

/**
 * Deleta uma categoria.
 * Nota: O backend retornará erro se a categoria estiver em uso (onDelete: RESTRICT).
 * Rota: DELETE /categorias-fornecedor/:id
 */
export const deleteCategoria = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete<{ message: string }>(`/categorias-fornecedor/${id}`);
  return response.data;
};