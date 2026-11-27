export const dynamic = 'force-dynamic';
'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useCart } from '@/context/CartContext'
import { formatPrice } from '@/lib/utils'
import { getImageUrl } from '@/lib/image'
import { strings } from '@/lib/strings'
import QuantityStepper from '@/components/QuantityStepper'

// ── Types for the lookup API response ─────────────────────────────────────────

interface FreshProduct {
  id: number
  name: string
  slug: string
  price: number
  imagePath: string
  isAvailable: boolean
  category: { name: string }
}

interface EnrichedLine {
  productId: number
  quantity: number
  product: FreshProduct | null
}

export default function CartPage() {
  const { lines, setQuantity, remove, itemCount, hydrated } = useCart()
  const [enriched, setEnriched] = useState<EnrichedLine[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch fresh product data from the server on every render
  useEffect(() => {
    if (lines.length === 0) {
      setEnriched([])
      setLoading(false)
      return
    }

    setLoading(true)
    fetch('/api/cart/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productIds: lines.map((l) => l.productId) }),
    })
      .then((r) => r.json())
      .then((data: { products: FreshProduct[] }) => {
        const productMap = new Map(data.products.map((p) => [p.id, p]))
        setEnriched(
          lines.map((l) => ({
            ...l,
            product: productMap.get(l.productId) ?? null,
          })),
        )
      })
      .catch(() => {
        // Keep stale enriched on error
      })
      .finally(() => setLoading(false))
  }, [lines])

  const hasBlocked = enriched.some(
    (l) => l.product === null || !l.product.isAvailable,
  )

  const total = enriched.reduce((sum, l) => {
    if (!l.product || !l.product.isAvailable) return sum
    return sum + l.product.price * l.quantity
  }, 0)

  if (loading || !hydrated) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center text-gray-400">
        {strings.loading}
      </div>
    )
  }

  if (itemCount === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <p className="text-5xl mb-4">🛒</p>
        <h1 className="text-2xl font-black text-gray-800 mb-2">{strings.cartEmpty}</h1>
        <p className="text-gray-500 mb-8">{strings.cartEmptyHint}</p>
        <Link
          href="/products"
          className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-bold px-6 py-3 rounded-xl transition-colors"
        >
          {strings.cartGoShopping}
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-black text-gray-800 mb-6">{strings.cartTitle}</h1>

      <ul className="space-y-4 mb-8">
        {enriched.map((line) => {
          const p = line.product
          const blocked = p === null || !p.isAvailable
          const imageUrl = p ? getImageUrl(p.imagePath) : undefined

          return (
            <li
              key={line.productId}
              className={[
                'flex gap-4 bg-white rounded-2xl border p-4 shadow-sm',
                blocked ? 'border-red-200 bg-red-50' : 'border-gray-100',
              ].join(' ')}
            >
              {/* Image */}
              <div className="shrink-0 w-20 h-20 rounded-xl overflow-hidden bg-gray-100">
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt={p?.name ?? ''}
                    width={80}
                    height={80}
                    className="object-cover w-full h-full"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth={1} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Z" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex flex-col flex-1 gap-1 min-w-0">
                {p ? (
                  <Link
                    href={`/products/${p.slug}`}
                    className="font-bold text-gray-800 hover:text-brand-600 transition-colors line-clamp-2 text-sm"
                  >
                    {p.name}
                  </Link>
                ) : (
                  <span className="font-bold text-gray-400 text-sm">منتج محذوف</span>
                )}

                {blocked && (
                  <p
                    className="text-xs text-red-600 font-medium"
                    role="alert"
                    aria-live="polite"
                  >
                    {p === null ? strings.cartUnknownWarning : strings.cartUnavailableWarning}
                  </p>
                )}

                <div className="flex items-center justify-between mt-auto flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <QuantityStepper
                      value={line.quantity}
                      onChange={(v) => setQuantity(line.productId, v)}
                      disabled={blocked}
                      size="sm"
                    />
                    {p && !blocked && (
                      <span className="text-sm font-bold text-brand-600">
                        {formatPrice(p.price * line.quantity)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(line.productId)}
                    className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors"
                    aria-label={`حذف ${p?.name ?? 'المنتج'}`}
                  >
                    {strings.cartRemove}
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {/* Total */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 flex items-center justify-between">
        <span className="text-lg font-black text-gray-800">{strings.cartTotal}</span>
        <span className="text-2xl font-black text-brand-600">{formatPrice(total)}</span>
      </div>

      {/* Blocked hint */}
      {hasBlocked && (
        <p className="text-sm text-red-600 font-medium mb-4" role="alert" aria-live="polite">
          {strings.cartBlockedHint}
        </p>
      )}

      {/* Checkout button */}
      {hasBlocked ? (
        <button
          disabled
          className="w-full py-4 bg-gray-200 text-gray-400 font-bold rounded-2xl text-lg cursor-not-allowed"
        >
          {strings.cartCheckout}
        </button>
      ) : (
        <Link
          href="/checkout"
          className="block w-full py-4 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-2xl text-lg text-center transition-colors shadow-sm"
        >
          {strings.cartCheckout}
        </Link>
      )}
    </div>
  )
}
