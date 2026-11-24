/**
 * Shared constants safe to import in both server and client code.
 */
export const ALLOWED_SORTS = ['newest', 'price-asc', 'price-desc'] as const
export type AllowedSort = (typeof ALLOWED_SORTS)[number]

export const PAGE_SIZE = 12
