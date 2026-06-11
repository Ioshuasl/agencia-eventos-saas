/** Permissão atômica da ACL (`permissions`). */
export interface PermissionAttributes {
  id: number;
  nome: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreatePermissionInput {
  nome: string;
}

export interface UpdatePermissionInput {
  nome?: string;
}

export interface ListPermissionsFilters {
  search?: string;
}
