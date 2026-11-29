import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getProductBySlug, getRelatedProducts } from '@/lib/queries'
import { formatPrice, calcDiscountPct } from '@/lib/utils'
import { getImageUrl } from '@/lib/image'
import { strings } from '@/lib/strings'
import { siteConfig } from '@/lib/site-config'
import { getSiteSettings } from '@/lib/site-settings'
import ProductCard from '@/components/ProductCard'
import { FullAddToCart } from '@/components/AddToCartButton'

// Revalidated on-demand when the admin edits a product (revalidatePath calls
// in /api/admin/products). Falls back to 1-hour revalidation as a safety net.
export const revalidate = 3600

interface Props {
  params: { slug: string }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProductBySlug(params.slug)
  if (!product) {
    return { title: strings.productNotFound }
  }
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    openGraph: {
      title: `${product.name} | ${siteConfig.name}`,
      description: product.description.slice(0, 160),
    },
  }
}

export default async function ProductPage({ params }: Props) {
  const product = await getProductBySlug(params.slug)

  if (!product) {
    notFound()
  }

  const related = await getRelatedProducts(product, 4)
  const settings = await getSiteSettings()
  const imageUrl = getImageUrl(product.imagePath)
  const hasDiscount =
    product.oldPrice != null && product.oldPrice > product.price
  const discountPct = hasDiscount
    ? calcDiscountPct(product.price, product.oldPrice!)
    : 0

  const waMessage = encodeURIComponent(
    `السلام عليكم، أريد الاستفسار عن: ${product.name} - السعر: ${formatPrice(product.price)}`,
  )
  const waLink = `https://wa.me/${settings.whatsapp}?text=${waMessage}`

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="text-sm text-gray-500 mb-6 flex items-center gap-1 flex-wrap">
        <Link href="/products" className="hover:text-brand-600 transition-colors">
          {strings.catalogTitle}
        </Link>
        <span>/</span>
        <Link
          href={`/products?category=${product.category.slug}`}
          className="hover:text-brand-600 transition-colors"
        >
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-gray-800 font-medium line-clamp-1">{product.name}</span>
      </nav>

      {/* Main product section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-14">
        {/* Image */}
        <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-gray-100 shadow-sm">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={product.name}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 50vw"
              priority
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg
                className="w-24 h-24 text-gray-300"
                fill="none"
                stroke="currentColor"
                strokeWidth={1}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
                />
              </svg>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col gap-4">
          {/* Category */}
          <Link
            href={`/products?category=${product.category.slug}`}
            className="text-sm font-medium text-brand-500 hover:text-brand-700 transition-colors w-fit"
          >
            {product.category.name}
          </Link>

          {/* Name */}
          <h1 className="text-3xl font-black text-gray-900 leading-snug">{product.name}</h1>

          {/* Price */}
          <div className="flex items-baseline gap-3 flex-wrap">
            <p className="text-3xl font-black text-brand-600">{formatPrice(product.price)}</p>
            {hasDiscount && (
              <>
                <p className="text-lg text-gray-400 line-through" aria-label={strings.oldPriceLabel}>
                  {formatPrice(product.oldPrice!)}
                </p>
                <span className="bg-accent-500 text-white text-sm font-bold px-2.5 py-0.5 rounded-full">
                  {strings.discountBadge(discountPct)}
                </span>
              </>
            )}
          </div>

          {/* Availability */}
          <div>
            {product.isAvailable ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-green-600 bg-green-50 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
                {strings.available}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600 bg-red-50 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
                {strings.unavailable}
              </span>
            )}
          </div>

          {/* Description */}
          {product.description && (
            <p className="text-gray-600 leading-relaxed text-sm">{product.description}</p>
          )}

          {/* Add to cart */}
          <FullAddToCart productId={product.id} isAvailable={product.isAvailable} />

          {/* WhatsApp inquiry */}
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-bold px-6 py-3 rounded-xl text-base transition-colors shadow-sm"
          >
            <svg className="w-5 h-5 shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
            </svg>
            {strings.whatsappAsk}
          </a>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <section>
          <h2 className="text-xl font-black text-gray-800 mb-4">{strings.relatedProducts}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
