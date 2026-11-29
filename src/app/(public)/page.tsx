import Link from 'next/link'
import Image from 'next/image'
import { siteConfig } from '@/lib/site-config'
import { strings } from '@/lib/strings'
import { getCategories, getFeaturedProducts } from '@/lib/queries'
import ProductCard from '@/components/ProductCard'

// Revalidated on-demand when the admin edits a product (revalidatePath calls
// in /api/admin/products). Falls back to 1-hour revalidation as a safety net.
export const revalidate = 3600

export default async function HomePage() {
  const [categories, featured] = await Promise.all([
    getCategories(),
    getFeaturedProducts(8),
  ])

  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-bl from-brand-600 to-brand-800 text-white py-20 px-4 text-center">
        <h1 className="sr-only">{siteConfig.name}</h1>
        <div className="inline-block bg-white rounded-3xl shadow-lg p-4 mb-6">
          <Image
            src="/logo.png"
            alt={siteConfig.name}
            width={175}
            height={352}
            priority
            className="h-44 md:h-56 w-auto"
          />
        </div>
        <p className="text-lg md:text-xl text-brand-100 mb-8 max-w-md mx-auto">
          {siteConfig.tagline}
        </p>
        <Link
          href="/products"
          className="inline-block bg-accent-500 hover:bg-accent-600 text-white font-bold px-8 py-3 rounded-xl text-lg shadow-lg transition-colors"
        >
          {strings.browseProducts}
        </Link>
      </section>

      {/* Features strip */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
          {strings.features.map(({ icon, title, text }) => (
            <div key={title} className="flex flex-col items-center gap-2 p-4">
              <span className="text-4xl">{icon}</span>
              <h2 className="font-bold text-gray-800">{title}</h2>
              <p className="text-sm text-gray-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories grid */}
      {categories.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 py-10">
          <h2 className="text-2xl font-black text-gray-800 mb-6">{strings.allCategories}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {categories.slice(0, 10).map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="flex flex-col items-center justify-center gap-2 bg-white border border-brand-100 rounded-2xl p-4 text-center hover:bg-brand-50 hover:border-brand-300 transition-colors shadow-sm"
              >
                <span className="text-3xl">🧴</span>
                <span className="text-sm font-bold text-gray-700">{cat.name}</span>
              </Link>
            ))}
            {categories.length > 10 && (
              <Link
                href="/products"
                className="flex flex-col items-center justify-center gap-2 bg-brand-50 border border-brand-200 rounded-2xl p-4 text-center hover:bg-brand-100 hover:border-brand-300 transition-colors shadow-sm"
              >
                <span className="text-3xl">↔</span>
                <span className="text-sm font-bold text-brand-700">
                  {strings.seeAllCategories}
                </span>
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 pb-14">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-black text-gray-800">{strings.featuredProducts}</h2>
            <Link
              href="/products"
              className="text-sm font-medium text-brand-600 hover:text-brand-800 transition-colors"
            >
              عرض الكل ←
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
