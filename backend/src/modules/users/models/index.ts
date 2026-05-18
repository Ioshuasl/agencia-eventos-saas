import { Cargo } from './cargo_model.js';
import { Membro } from './membro_model.js';
import { Permission } from './permission_model.js';
import { Role } from './role_model.js';
import { RolePermission } from './role_permission_model.js';
import { User } from './user_model.js';
import { UsuarioAdmin } from './usuario_admin_model.js';
import { UserRole } from './user_role_model.js';

/**
 * Associações somente dentro do módulo `users`.
 * `Membro.funcao_padrao_id` → `funcoes` será ligada no composition root quando o módulo `equipe` existir.
 */
export function associateUsersModels(): void {
  User.hasOne(UsuarioAdmin, { foreignKey: 'user_id', as: 'admin_profile' });
  UsuarioAdmin.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

  User.hasOne(Membro, { foreignKey: 'user_id', as: 'membro_profile' });
  Membro.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

  UsuarioAdmin.belongsTo(Cargo, { foreignKey: 'cargo_id', as: 'cargo' });
  Cargo.hasMany(UsuarioAdmin, { foreignKey: 'cargo_id', as: 'usuarios_admin' });

  User.belongsToMany(Role, {
    through: UserRole,
    foreignKey: 'user_id',
    otherKey: 'role_id',
    as: 'roles',
  });
  Role.belongsToMany(User, {
    through: UserRole,
    foreignKey: 'role_id',
    otherKey: 'user_id',
    as: 'users',
  });

  Role.belongsToMany(Permission, {
    through: RolePermission,
    foreignKey: 'role_id',
    otherKey: 'permission_id',
    as: 'permissions',
  });
  Permission.belongsToMany(Role, {
    through: RolePermission,
    foreignKey: 'permission_id',
    otherKey: 'role_id',
    as: 'roles',
  });
}

associateUsersModels();

export {
  Cargo,
  Membro,
  Permission,
  Role,
  RolePermission,
  User,
  UsuarioAdmin,
  UserRole,
};

export type { CargoCreationAttributes } from './cargo_model.js';
export type { MembroCreationAttributes } from './membro_model.js';
export type { PermissionCreationAttributes } from './permission_model.js';
export type { RoleCreationAttributes } from './role_model.js';
export type { UserCreationAttributes } from './user_model.js';
export type { UsuarioAdminCreationAttributes } from './usuario_admin_model.js';
