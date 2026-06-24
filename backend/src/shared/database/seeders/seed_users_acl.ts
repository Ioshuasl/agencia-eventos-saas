import bcrypt from 'bcrypt';
import { USER_TIPO } from '../../../modules/users/enum/index.js';
import type { CargoAttributes } from '../../../modules/users/interfaces/cargo_interface.js';
import type { PermissionAttributes } from '../../../modules/users/interfaces/permission_interface.js';
import type { RoleAttributes } from '../../../modules/users/interfaces/role_interface.js';
import type { UserAttributes } from '../../../modules/users/interfaces/user_interface.js';
import { Cargo } from '../../../modules/users/models/cargo_model.js';
import { Permission } from '../../../modules/users/models/permission_model.js';
import { Role } from '../../../modules/users/models/role_model.js';
import { RolePermission } from '../../../modules/users/models/role_permission_model.js';
import { User } from '../../../modules/users/models/user_model.js';
import { UserRole } from '../../../modules/users/models/user_role_model.js';
import { UsuarioAdmin } from '../../../modules/users/models/usuario_admin_model.js';

const DEFAULT_PERMISSIONS = [
  '*',
  'users:read',
  'users:write',
  'roles:read',
  'roles:write',
  'enderecos:read',
  'enderecos:write',
  'clientes:read',
  'clientes:write',
  'orcamentos:read',
  'orcamentos:write',
  'orcamentos:aprovar',
  'eventos:read',
  'eventos:write',
  'fornecedores:read',
  'fornecedores:write',
  'configuracoes:read',
  'configuracoes:write',
  'equipe:read',
  'equipe:write',
  'financeiro:read',
  'financeiro:write',
  'formularios:read',
  'formularios:write',
  'checklist:read',
  'checklist:write',
  'dashboard:read',
  'dashboard:write',
  'relatorios:read',
  'notificacoes:read',
  'notificacoes:write',
  'autocadastros:read',
  'autocadastros:write',
] as const;

const ADMIN_ROLE_NAME = 'admin';

export async function seedUsersAcl(): Promise<void> {
  if (process.env.SEED_ACL === 'false') return;

  const permissionMap = new Map<string, InstanceType<typeof Permission>>();

  for (const nome of DEFAULT_PERMISSIONS) {
    const [permission] = await Permission.findOrCreate({
      where: { nome },
      defaults: { nome },
    });
    permissionMap.set(nome, permission);
  }

  const [adminRole] = await Role.findOrCreate({
    where: { nome: ADMIN_ROLE_NAME },
    defaults: { nome: ADMIN_ROLE_NAME },
  });

  const adminRoleId = (adminRole.get({ plain: true }) as RoleAttributes).id;
  for (const permission of permissionMap.values()) {
    const permissionId = (permission.get({ plain: true }) as PermissionAttributes).id;
    await RolePermission.findOrCreate({
      where: { role_id: adminRoleId, permission_id: permissionId },
      defaults: { role_id: adminRoleId, permission_id: permissionId },
    });
  }

  if (process.env.SEED_ADMIN === 'false') return;

  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@oppus.local';
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'admin123';
  const username = process.env.SEED_ADMIN_USERNAME ?? 'admin';
  const cpf = process.env.SEED_ADMIN_CPF ?? '00000000000';

  const [user, created] = await User.findOrCreate({
    where: { email },
    defaults: {
      email,
      username,
      senha_hash: await bcrypt.hash(password, 10),
      tipo: USER_TIPO.ADMIN,
      ativo: true,
    },
  });

  if (!created && !user.get('senha_hash')) {
    await user.update({ senha_hash: await bcrypt.hash(password, 10) });
  }

  await user.update({ username, tipo: USER_TIPO.ADMIN, ativo: true });

  const [cargo] = await Cargo.findOrCreate({
    where: { nome: 'Administrador' },
    defaults: { nome: 'Administrador' },
  });

  const userId = (user.get({ plain: true }) as UserAttributes).id;
  const cargoId = (cargo.get({ plain: true }) as CargoAttributes).id;

  await UsuarioAdmin.findOrCreate({
    where: { user_id: userId },
    defaults: {
      user_id: userId,
      nome: 'Administrador Oppus',
      cpf,
      telefone: null,
      cargo_id: cargoId,
      endereco_id: null,
    },
  });

  await UserRole.findOrCreate({
    where: { user_id: userId, role_id: adminRoleId },
    defaults: { user_id: userId, role_id: adminRoleId },
  });
}
