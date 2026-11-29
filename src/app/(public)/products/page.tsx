import type { Metadata } from 'next'
import Link from 'next/link'
import { getCategories, getProducts } from '@/lib/queries'
import { ALLOWED_SORTS } from '@/lib/constants'
import { strings } from '@/lib/strings'
import ProductCard from '@/components/ProductCard'
import SortSelect from '@/components/SortSelect'

// Revalidated on-demand when the admin edits a product (revalidatePath calls
// in /api/admin/products). Falls back to 1-hour revalidation as a safety net.
export const revalidate = 3600

export const metadata: Metadata = {
  title: 'المنتجات',
  description: 'تصفح جميع منتجات الحمد للتنظيف',
}

// ---------- Param helpers ----------

function parsePage(raw: string | undefined): number {
  const n = parseInt(raw ?? '1', 10)
  return Number.isFinite(n) && n > 0 ? n : 1
}

function parseSort(raw: string | undefined): (typeof ALLOWED_SORTS)[number] {
  if (raw && (ALLOWED_SORTS as readonly string[]).includes(raw)) {
    return raw as (typeof ALLOWED_SORTS)[number]
  }
  return 'newest'
}

function parseCategorySlug(raw: string | undefined, allowed: string[]): string | undefined {
  if (raw && allowed.includes(raw)) return raw
  return undefined
}

// ---------- Page ----------

interface PageProps {
  searchParams: {
    q?: string
    category?: string
    sort?: string
    page?: string
  }
}

export default async function ProductsPage({ searchParams }: PageProps) {
  const categories = await getCategories()
  const slugs = categories.map((c) => c.slug)

  const q = typeof searchParams.q === 'string' ? searchParams.q.slice(0, 100) : undefined
  const sort = parseSort(searchParams.sort)
  const categorySlug = parseCategorySlug(searchParams.category, slugs)
  const page = parsePage(searchParams.page)

  const { products, total, totalPages } = await getProducts({
    q,
    categorySlug,
    sort,
    page,
    pageSize: 12,
  })

  // Build a URL preserving current params with selective overrides.
  function buildUrl(overrides: Record<string, string | undefined>) {
    const params = new URLSearchParams()
    const current: Record<string, string | undefined> = {
      q,
      category: categorySlug,
      sort: sort !== 'newest' ? sort : undefined,
      page: page !== 1 ? String(page) : undefined,
    }
    const merged = { ...current, ...overrides }
    for (const [k, v] of Object.entries(merged)) {
      if (v !== undefined && v !== '') params.set(k, v)
    }
    const qs = params.toString()
    return `/products${qs ? `?${qs}` : ''}`
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-black text-gray-800 mb-6">{strings.catalogTitle}</h1>

      {/* ---- Search box (plain GET form) ---- */}
      <form method="GET" action="/products" className="mb-4">
        <div className="flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={q ?? ''}
            placeholder={strings.searchPlaceholder}
            className="flex-1 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white"
          />
          {/* Preserve category & sort when submitting search */}
          {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
          {sort !== 'newest' && <input type="hidden" name="sort" value={sort} />}
          <button
            type="submit"
            className="bg-brand-600 hover:bg-brand-700 text-white font-medium px-4 py-2 rounded-xl text-sm transition-colors"
          >
            بحث
          </button>
        </div>
      </form>

      {/* ---- Category chips (links, no form) ---- */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Link
          href={buildUrl({ category: undefined, page: undefined })}
          className={[
            'px-3 py-1.5 rounded-full text-sm font-medium border transition-colors',
            !categorySlug
              ? 'bg-brand-600 text-white border-brand-600'
              : 'bg-white text-gray-600 border-gray-200 hover:border-brand-400',
          ].join(' ')}
        >
          {strings.allCategories2}
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={buildUrl({ category: cat.slug, page: undefined })}
            className={[
              'px-3 py-1.5 rounded-full text-sm font-medium border transition-colors',
              categorySlug === cat.slug
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-gray-600 border-gray-200 hover:border-brand-400',
            ].join(' ')}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {/* ---- Sort (client component, instant navigation) ---- */}
      <div className="flex items-center gap-2 mb-6">
        <label htmlFor="sort-select" className="text-sm font-medium text-gray-600">
          {strings.sortLabel}:
        </label>
        <SortSelect current={sort} q={q} categorySlug={categorySlug} />
      </div>

      {/* Result count */}
      <p className="text-sm text-gray-500 mb-4">
        {total === 0 ? strings.noProductsFound : `${total} منتج`}
      </p>

      {/* Products grid */}
      {products.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-2xl font-bold text-gray-400 mb-2">{strings.noProductsFound}</p>
          <p className="text-sm text-gray-400">{strings.noProductsHint}</p>
          <Link
            href="/products"
            className="mt-6 inline-block text-brand-600 font-medium hover:underline text-sm"
          >
            عرض كل المنتجات
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          className="mt-10 flex items-center justify-center gap-3"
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
          <span className="text-sm text-gray-500">{strings.pageOf(page, totalPages)}</span>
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
