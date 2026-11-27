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
