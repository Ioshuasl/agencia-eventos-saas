import { z } from 'zod';

export const checklistItemActionIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
