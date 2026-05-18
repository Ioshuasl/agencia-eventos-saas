export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

export interface PaginatedResult<T> {
  page: number;
  limit: number;
  total: number;
  data: T[];
}

export interface PaginationDefaults {
  page?: number;
  limit?: number;
  maxLimit?: number;
}

function toPositiveInt(value: unknown, fallback: number): number {
  const n = typeof value === 'string' ? Number.parseInt(value, 10) : Number(value);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.floor(n);
}

/**
 * Extrai `page` e `limit` de query params Express (strings).
 */
export function parsePagination(
  query: Record<string, unknown>,
  defaults: PaginationDefaults = {},
): PaginationParams {
  const defaultPage = defaults.page ?? 1;
  const defaultLimit = defaults.limit ?? 20;
  const maxLimit = defaults.maxLimit ?? 100;

  const page = toPositiveInt(query.page, defaultPage);
  let limit = toPositiveInt(query.limit, defaultLimit);
  if (limit > maxLimit) limit = maxLimit;

  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

export function buildPaginatedResult<T>(
  data: T[],
  total: number,
  params: Pick<PaginationParams, 'page' | 'limit'>,
): PaginatedResult<T> {
  return {
    page: params.page,
    limit: params.limit,
    total,
    data,
  };
}
