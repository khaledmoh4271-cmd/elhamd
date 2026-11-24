/**
 * Shared constants safe to import in both server and client code.
 */
export const ALLOWED_SORTS = ['newest', 'price-asc', 'price-desc'] as const
export type AllowedSort = (typeof ALLOWED_SORTS)[number]

export const PAGE_SIZE = 12

/**
 * Order status values, mirrored from the Prisma OrderStatus enum so client
 * components can use them without importing @prisma/client.
 */
export const ORDER_STATUSES = ['NEW', 'CONFIRMED', 'DELIVERED', 'CANCELLED'] as const
export type OrderStatusValue = (typeof ORDER_STATUSES)[number]
