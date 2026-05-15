import { Cargo } from './cargo.model.js';
import { Membro } from './membro.model.js';
import { Permission } from './permission.model.js';
import { Role } from './role.model.js';
import { RolePermission } from './role-permission.model.js';
import { User } from './user.model.js';
import { UsuarioAdmin } from './usuario-admin.model.js';
import { UserRole } from './user-role.model.js';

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

export type { CargoCreationAttributes } from './cargo.model.js';
export type { MembroCreationAttributes } from './membro.model.js';
export type { PermissionCreationAttributes } from './permission.model.js';
export type { RoleCreationAttributes } from './role.model.js';
export type { UserCreationAttributes } from './user.model.js';
export type { UsuarioAdminCreationAttributes } from './usuario-admin.model.js';
