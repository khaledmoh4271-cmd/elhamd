import Link from 'next/link'
import Image from 'next/image'
import type { ProductWithCategory } from '@/lib/queries'
import { formatPrice, calcDiscountPct } from '@/lib/utils'
import { getImageUrl } from '@/lib/image'
import { strings } from '@/lib/strings'
import { CompactAddToCart } from './AddToCartButton'

interface ProductCardProps {
  product: ProductWithCategory
}

export default function ProductCard({ product }: ProductCardProps) {
  const imageUrl = getImageUrl(product.imagePath)
  const hasDiscount =
    product.oldPrice != null && product.oldPrice > product.price
  const discountPct = hasDiscount
    ? calcDiscountPct(product.price, product.oldPrice!)
    : 0

  return (
    <div className="group flex flex-col bg-white rounded-2xl shadow-sm hover:shadow-md border border-gray-100 overflow-hidden transition-shadow duration-200">
      {/* Clickable image + info area */}
      <Link href={`/products/${product.slug}`} className="flex flex-col flex-1">
        {/* Image */}
        <div className="relative w-full aspect-square bg-gray-100">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={product.name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg
                className="w-16 h-16 text-gray-300"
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

          {/* Unavailable badge */}
          {!product.isAvailable && (
            <span className="absolute top-2 start-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {strings.unavailable}
            </span>
          )}

          {/* Discount badge */}
          {hasDiscount && (
            <span className="absolute top-2 end-2 bg-accent-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {strings.discountBadge(discountPct)}
            </span>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col flex-1 p-3 gap-1">
          <span className="text-xs text-brand-500 font-medium">{product.category.name}</span>
          <h3 className="text-sm font-bold text-gray-800 leading-snug line-clamp-2 group-hover:text-brand-600 transition-colors">
            {product.name}
          </h3>
          <p className="mt-auto pt-2 text-brand-600 font-black text-base">
            {formatPrice(product.price)}
          </p>
          {hasDiscount && (
            <p className="text-xs text-gray-400 line-through leading-tight">
              {formatPrice(product.oldPrice!)}
            </p>
          )}
        </div>
      </Link>

      {/* Add to cart — outside the Link to avoid nested interactives */}
      <div className="px-3 pb-3">
        <CompactAddToCart productId={product.id} isAvailable={product.isAvailable} />
      </div>
    </div>
  )
}
