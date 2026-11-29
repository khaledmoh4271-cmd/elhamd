import 'server-only'
import { prisma } from './prisma'
import type { Category, Product } from '@prisma/client'
import { ALLOWED_SORTS, type AllowedSort } from './constants'

export type { AllowedSort } from './constants'
export { ALLOWED_SORTS } from './constants'

// ---------- Types ----------

export type ProductWithCategory = Product & { category: Category }

export type PaginatedProducts = {
  products: ProductWithCategory[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export type GetProductsParams = {
  q?: string
  categorySlug?: string
  sort?: 'newest' | 'price-asc' | 'price-desc'
  page?: number
  pageSize?: number
}

// ---------- Queries ----------

export async function getCategories(): Promise<Category[]> {
  return prisma.category.findMany({ orderBy: { sortOrder: 'asc' } })
}

export async function getFeaturedProducts(limit = 8): Promise<ProductWithCategory[]> {
  return prisma.product.findMany({
    where: { isFeatured: true },
    include: { category: true },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
}

export async function getProducts({
  q,
  categorySlug,
  sort = 'newest',
  page = 1,
  pageSize = 12,
}: GetProductsParams): Promise<PaginatedProducts> {
  const safeSort: AllowedSort = ALLOWED_SORTS.includes(sort as AllowedSort)
    ? (sort as AllowedSort)
    : 'newest'

  const orderBy =
    safeSort === 'price-asc'
      ? ({ price: 'asc' } as const)
      : safeSort === 'price-desc'
        ? ({ price: 'desc' } as const)
        : ({ createdAt: 'desc' } as const)

  const safePage = Number.isInteger(page) && page > 0 ? page : 1
  const safePageSize = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 12

  const where = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' as const } },
            { description: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {}),
    ...(categorySlug ? { category: { slug: categorySlug } } : {}),
  }

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: { category: true },
      orderBy,
      skip: (safePage - 1) * safePageSize,
      take: safePageSize,
    }),
  ])

  return {
    products,
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.max(1, Math.ceil(total / safePageSize)),
  }
}

export async function getProductBySlug(slug: string): Promise<ProductWithCategory | null> {
  return prisma.product.findUnique({
    where: { slug },
    include: { category: true },
  })
}

export async function getRelatedProducts(
  product: ProductWithCategory,
  limit = 4,
): Promise<ProductWithCategory[]> {
  return prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
    },
    include: { category: true },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
}

// ---------- Weekly offers ----------
// An "offer" = available product with oldPrice NOT NULL **and** oldPrice > price.
// Prisma cannot compare two columns in a standard filter, so the strict `>`
// check runs in JS via isOfferRow — the single source of truth used by BOTH
// the header count (HeaderServer) and the /offers page, so they can never
// disagree again.

interface OfferRow {
  isAvailable: boolean
  price: number
  oldPrice: number | null
}

function isOfferRow(p: OfferRow): boolean {
  return p.isAvailable && p.oldPrice !== null && p.oldPrice > p.price
}

const OFFERS_DB_WHERE = {
  isAvailable: true,
  oldPrice: { not: null },
} as const

/** All current offer products (available + oldPrice > price), newest first.
 *  Returns [] on DB failure so /offers shows the empty state rather than crashing. */
export async function getOfferProducts(): Promise<ProductWithCategory[]> {
  try {
    const rows = await prisma.product.findMany({
      where: OFFERS_DB_WHERE,
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    })
    return rows.filter(isOfferRow)
  } catch (e) {
    console.error('getOfferProducts failed (returning []):', e)
    return []
  }
}

/** Count of current offers — uses the same isOfferRow predicate as above.
 *  Never throws: on a DB failure it returns 0 (link shows OFF) instead of
 *  taking the whole public layout down with it. */
export async function countOfferProducts(): Promise<number> {
  try {
    const rows = await prisma.product.findMany({
      where: OFFERS_DB_WHERE,
      select: { isAvailable: true, price: true, oldPrice: true },
    })
    return rows.filter(isOfferRow).length
  } catch (e) {
    console.error('countOfferProducts failed (returning 0):', e)
    return 0
  }
}
