import api from '../api';
import { type UsuarioInterface } from '../../types/Usuario/UsuarioInterface';
import { type PermissaoInterface } from '../../types/Permissao/PermissaoInterface'; 
import { type UsuarioFormData } from '../../schemas/UsuarioSchema'; // TODO: Ajuste o caminho

/**
 * Busca a lista de todos os usuários do sistema.
 * @returns Uma Promise que resolve com um array de usuários.
 */
export const getUsuarios = async (): Promise<UsuarioInterface[]> => {
  const response = await api.get('/usuarios');
  console.log(response.data)
  return response.data;
};

/**
 * Busca os dados de um usuário específico pelo ID, incluindo suas permissões.
 * @param id O ID do usuário.
 * @returns Uma Promise que resolve com o objeto do usuário.
 */
export const getUsuarioById = async (id: number): Promise<UsuarioInterface & { permissoes?: PermissaoInterface[] }> => {
  const response = await api.get(`/usuarios/${id}`);
  console.log(response.data)
  return response.data;
};

/**
 * Cria um novo usuário no sistema.
 * @param data Os dados do formulário do novo usuário.
 * @returns Uma Promise que resolve com o objeto do usuário recém-criado.
 */
// 3. Usar UsuarioFormData
export const createUsuario = async (data: UsuarioFormData): Promise<UsuarioInterface> => {
  if (!data.senha) { //
    throw new Error("Senha é obrigatória para criar usuário.");
  }
  const response = await api.post('/usuarios', data);
  return response.data;
};

/**
 * Atualiza os dados de um usuário existente.
 * @param id O ID do usuário a ser atualizado.
 * @param data Os dados a serem modificados (campos parciais).
 * @returns Uma Promise que resolve com o objeto do usuário atualizado.
 */
// 4. Usar Partial<UsuarioFormData>
export const updateUsuario = async (id: number, data: Partial<UsuarioFormData>): Promise<UsuarioInterface> => {
  // Se a senha for vazia, não a envie
  if (data.senha === '') {
    delete data.senha;
  }
  const response = await api.put(`/usuarios/${id}`, data);
  return response.data;
};

/**
 * Deleta um usuário do sistema.
 * @param id O ID do usuário a ser deletado.
 * @returns Uma Promise que resolve com uma mensagem de sucesso.
 */
export const deleteUsuario = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/usuarios/${id}`);
  return response.data;
};

/**
 * NOVO: Atualiza a distribuição de notificações em massa (Painel WhatsApp).
 * Define quais usuários recebem um determinado tipo de notificação.
 * * @param tipoNotificacao A chave do Enum (ex: 'financeiro_diario')
 * @param usuariosIds Array com os IDs dos usuários que devem receber (quem não estiver na lista ficará false)
 */
export const updateDistribuicaoNotificacao = async (tipoNotificacao: string, usuariosIds: number[]): Promise<{ message: string }> => {
  const response = await api.patch('/usuarios/distribuicao-notificacoes', {
    tipoNotificacao,
    usuariosIds
  });
  return response.data;
};