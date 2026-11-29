import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { strings } from '@/lib/strings'
import AdminProductCard from './AdminProductCard'

export const metadata: Metadata = {
  title: 'المنتجات',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 20

interface PageProps {
  searchParams: { q?: string; page?: string }
}

function parsePage(raw: string | undefined): number {
  const n = parseInt(raw ?? '1', 10)
  return Number.isFinite(n) && n > 0 ? n : 1
}

export default async function AdminProductsPage({ searchParams }: PageProps) {
  await requireAdmin()

  const q =
    typeof searchParams.q === 'string' ? searchParams.q.trim().slice(0, 100) : ''
  const page = parsePage(searchParams.page)

  const where = q ? { name: { contains: q, mode: 'insensitive' as const } } : {}

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: {
        category: true,
        _count: { select: { orderItems: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  // Build a URL preserving current params with selective overrides.
  function buildUrl(overrides: Record<string, string | undefined>) {
    const params = new URLSearchParams()
    const current: Record<string, string | undefined> = {
      q: q || undefined,
      page: page !== 1 ? String(page) : undefined,
    }
    const merged = { ...current, ...overrides }
    for (const [k, v] of Object.entries(merged)) {
      if (v !== undefined && v !== '') params.set(k, v)
    }
    const qs = params.toString()
    return `/admin/products${qs ? `?${qs}` : ''}`
  }

  return (
    <div dir="rtl" className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-2xl font-bold text-gray-800">{strings.adminNavProducts}</h1>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500 bg-gray-100 rounded-full px-3 py-1">
            {total} منتج
          </span>
          <Link
            href="/admin/products/new"
            className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-lg whitespace-nowrap transition-colors"
          >
            {strings.adminAddProduct}
          </Link>
        </div>
      </div>

      {/* Search */}
      <form method="GET" action="/admin/products" className="flex gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder={strings.adminSearchPlaceholder}
          className="flex-1 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white"
        />
        <button
          type="submit"
          className="bg-brand-600 hover:bg-brand-700 text-white font-medium px-4 py-2 rounded-xl text-sm transition-colors"
        >
          {strings.adminSearch}
        </button>
        {q && (
          <Link
            href="/admin/products"
            className="px-3 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 whitespace-nowrap"
          >
            {strings.adminSearchClear}
          </Link>
        )}
      </form>

      {/* Empty state */}
      {products.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center">
          <p className="text-lg font-medium text-gray-400">
            {q ? strings.noProductsFound : strings.adminNoProductsYet}
          </p>
          {!q && (
            <Link
              href="/admin/products/new"
              className="mt-4 inline-block bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              {strings.adminAddFirstProduct}
            </Link>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <li key={product.id} className="h-full">
              <AdminProductCard
                id={product.id}
                name={product.name}
                slug={product.slug}
                price={product.price}
                oldPrice={product.oldPrice}
                imagePath={product.imagePath}
                categoryName={product.category?.name ?? ''}
                isAvailable={product.isAvailable}
                isFeatured={product.isFeatured}
                orderItemCount={product._count.orderItems}
              />
            </li>
          ))}
        </ul>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          className="mt-6 flex items-center justify-center gap-3"
          aria-label="التنقل بين الصفحات"
        >
          {page > 1 && (
            <Link
              href={buildUrl({ page: String(page - 1) })}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-brand-50 hover:border-brand-300 transition-colors"
            >
              {strings.prevPage}
            </Link>
          )}
          <span className="text-sm text-gray-500">
            {strings.pageOf(page, totalPages)}
          </span>
          {page < totalPages && (
            <Link
              href={buildUrl({ page: String(page + 1) })}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-brand-50 hover:border-brand-300 transition-colors"
            >
              {strings.nextPage}
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
