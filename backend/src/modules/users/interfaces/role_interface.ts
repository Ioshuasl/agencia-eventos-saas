import type { PermissionAttributes } from './permission_interface.js';

/** Papéis de ACL (`roles`). */
export interface RoleAttributes {
  id: number;
  nome: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface RolePublic extends RoleAttributes {
  permissions: PermissionAttributes[];
}

export interface CreateRoleInput {
  nome: string;
}

export interface UpdateRoleInput {
  nome?: string;
}

export interface ListRolesFilters {
  search?: string;
}

export interface UserRolesResponse {
  user_id: number;
  roles: RolePublic[];
}
