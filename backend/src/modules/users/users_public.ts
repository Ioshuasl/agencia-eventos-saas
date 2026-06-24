import type { Transaction } from 'sequelize';
import type { CreateUserInput, UpdateUserInput, UserPublic } from './interfaces/user_interface.js';
import { authService } from './services/auth_service.js';
import { userActivityLogService } from './services/user_activity_log_service.js';
import { userService } from './services/user_service.js';

export { authService, AuthService } from './services/auth_service.js';
export { userService, UserService } from './services/user_service.js';
export { userActivityLogService, UserActivityLogService } from './services/user_activity_log_service.js';

export type { LoginResult, AuthUserSummary } from './interfaces/auth_interface.js';
export type {
  UserPublic,
  CreateUserInput,
  UpdateUserInput,
  UserMeResponse,
} from './interfaces/user_interface.js';
export type {
  CreateActivityLogInput,
  UserActivityLogPublic,
} from './interfaces/user_activity_log_interface.js';

export {
  USER_TIPO,
  USER_TIPO_VALUES,
  MEMBRO_TIPO,
  MEMBRO_TIPO_VALUES,
  PIX_TIPO,
  PIX_TIPO_VALUES,
} from './enum/index.js';
export type { UserTipo, MembroTipo, PixTipo } from './enum/index.js';

export {
  ACTIVITY_ACAO,
  ACTIVITY_ENTIDADE,
  logUserActivity,
} from './helpers/activity_log_helper.js';

/**
 * API pública do módulo users para consumo cross-module.
 * `authorize` vive em `shared/middlewares/authorize_middleware.ts` — não exportar daqui.
 */
export const usersPublic = {
  findById: (id: number, transaction?: Transaction): Promise<UserPublic> =>
    userService.findById(id, transaction),
  updateAtivo: (id: number, ativo: boolean, transaction?: Transaction): Promise<void> =>
    userService.updateAtivo(id, ativo, transaction),
  findCadastralForCliente: (clienteId: number, representanteIds: number[]) =>
    userActivityLogService.findCadastralForCliente(clienteId, representanteIds),
  login: authService.login.bind(authService),
  createUser: (data: CreateUserInput): Promise<UserPublic> => userService.create(data),
  createUserInTransaction: (data: CreateUserInput, transaction: Transaction): Promise<UserPublic> =>
    userService.createInTransaction(data, transaction),
  updateUser: (id: number, data: UpdateUserInput): Promise<UserPublic> =>
    userService.update(id, data),
};
