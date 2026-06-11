import { Endereco } from '../../enderecos/models/endereco_model.js';
import { Cargo } from './cargo_model.js';
import { Membro } from './membro_model.js';
import { Permission } from './permission_model.js';
import { Role } from './role_model.js';
import { RolePermission } from './role_permission_model.js';
import { User } from './user_model.js';
import { UserActivityLog } from './user_activity_log_model.js';
import { UserChecklistDiario } from './user_checklist_diario_model.js';
import { UsuarioAdmin } from './usuario_admin_model.js';
import { UserRole } from './user_role_model.js';

export function associateUsersModels(): void {
  User.hasOne(UsuarioAdmin, { foreignKey: 'user_id', as: 'admin_profile' });
  UsuarioAdmin.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

  User.hasOne(Membro, { foreignKey: 'user_id', as: 'membro_profile' });
  Membro.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

  UsuarioAdmin.belongsTo(Cargo, { foreignKey: 'cargo_id', as: 'cargo' });
  Cargo.hasMany(UsuarioAdmin, { foreignKey: 'cargo_id', as: 'usuarios_admin' });

  UsuarioAdmin.belongsTo(Endereco, { foreignKey: 'endereco_id', as: 'endereco' });
  Membro.belongsTo(Endereco, { foreignKey: 'endereco_id', as: 'endereco' });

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

  User.hasMany(UserActivityLog, { foreignKey: 'user_id', as: 'activity_logs' });
  UserActivityLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

  User.hasMany(UserChecklistDiario, { foreignKey: 'user_id', as: 'checklist_diario' });
  UserChecklistDiario.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
}

associateUsersModels();

export {
  Cargo,
  Membro,
  Permission,
  Role,
  RolePermission,
  User,
  UserActivityLog,
  UserChecklistDiario,
  UsuarioAdmin,
  UserRole,
};

export type { CargoCreationAttributes } from './cargo_model.js';
export type { MembroCreationAttributes } from './membro_model.js';
export type { PermissionCreationAttributes } from './permission_model.js';
export type { RoleCreationAttributes } from './role_model.js';
export type { UserCreationAttributes } from './user_model.js';
export type { UsuarioAdminCreationAttributes } from './usuario_admin_model.js';
export type { UserActivityLogCreationAttributes } from './user_activity_log_model.js';
export type { UserChecklistDiarioCreationAttributes } from './user_checklist_diario_model.js';
