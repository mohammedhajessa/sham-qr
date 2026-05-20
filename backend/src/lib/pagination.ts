import { z } from 'zod';

export const pagingQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(25),
});

export type PagingQuery = z.infer<typeof pagingQuery>;

export function parsePaging(query: unknown): PagingQuery & { skip: number; take: number } {
  const parsed = pagingQuery.parse(query ?? {});
  return { ...parsed, skip: (parsed.page - 1) * parsed.limit, take: parsed.limit };
}

export interface Paged<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export function paged<T>(data: T[], total: number, page: number, limit: number): Paged<T> {
  return {
    data,
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}
