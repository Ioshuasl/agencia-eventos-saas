/** Junção `user_roles` — N:N users ↔ roles. */
export interface UserRoleAttributes {
  user_id: number;
  role_id: number;
}
