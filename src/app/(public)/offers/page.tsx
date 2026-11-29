import type { Metadata } from 'next'
import Link from 'next/link'
import { getOfferProducts } from '@/lib/queries'
import { strings } from '@/lib/strings'
import ProductCard from '@/components/ProductCard'

// Revalidated on-demand when the admin edits a product (revalidatePath calls
// in /api/admin/products). Falls back to 1-hour revalidation as a safety net.
export const revalidate = 3600

export const metadata: Metadata = {
  title: strings.offersPageTitle,
  description: strings.offersPageDescription,
  openGraph: {
    title: strings.offersPageTitle,
    description: strings.offersPageDescription,
  },
}

export default async function OffersPage() {
  const offers = await getOfferProducts()

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-black text-gray-800 mb-2">{strings.offersPageTitle}</h1>
      <p className="text-sm text-gray-500 mb-8">{strings.offersPageDescription}</p>

      {offers.length === 0 ? (
        <div className="text-center py-24">
          <p className="text-5xl mb-4">🛍️</p>
          <h2 className="text-2xl font-bold text-gray-400 mb-2">{strings.offersEmptyHeading}</h2>
          <p className="text-sm text-gray-400 mb-8">{strings.offersEmptyHint}</p>
          <Link
            href="/products"
            className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-bold px-6 py-3 rounded-xl transition-colors text-sm"
          >
            {strings.catalogTitle}
          </Link>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500 mb-4">{offers.length} منتج</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {offers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
