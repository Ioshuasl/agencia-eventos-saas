import { z } from 'zod';

export const setRolePermissionsSchema = z.object({
  permission_ids: z.array(z.coerce.number().int().positive()),
});

export const setUserRolesSchema = z.object({
  role_ids: z.array(z.coerce.number().int().positive()),
});

export type SetRolePermissionsSchema = z.infer<typeof setRolePermissionsSchema>;
export type SetUserRolesSchema = z.infer<typeof setUserRolesSchema>;
