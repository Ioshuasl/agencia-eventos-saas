import { z } from 'zod';

const paginationFields = {
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
};

export const portalFornecedorListQuerySchema = z.object(paginationFields);

export const portalFornecedorEventoParamsSchema = z.object({
  eventoId: z.coerce.number().int().positive(),
});

export type PortalFornecedorListQuerySchema = z.infer<typeof portalFornecedorListQuerySchema>;
export type PortalFornecedorEventoParamsSchema = z.infer<typeof portalFornecedorEventoParamsSchema>;
