import { z } from 'zod';
import { ORCAMENTO_STATUS_VALUES } from '../../orcamentos/enum/index.js';

const paginationFields = {
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
};

export const portalClienteListQuerySchema = z.object(paginationFields);

export const portalClienteOrcamentosQuerySchema = z.object({
  ...paginationFields,
  status: z.enum(ORCAMENTO_STATUS_VALUES).optional(),
});

export type PortalClienteListQuerySchema = z.infer<typeof portalClienteListQuerySchema>;
export type PortalClienteOrcamentosQuerySchema = z.infer<typeof portalClienteOrcamentosQuerySchema>;
