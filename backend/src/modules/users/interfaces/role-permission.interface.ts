/** Junção `role_permissions` — N:N roles ↔ permissions. */
export interface RolePermissionAttributes {
  role_id: number;
  permission_id: number;
}
