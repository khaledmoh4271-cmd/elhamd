'use client'

import { useState } from 'react'
import { useCart } from '@/context/CartContext'
import { strings } from '@/lib/strings'
import QuantityStepper from './QuantityStepper'

// ── Compact variant: used on ProductCard ──────────────────────────────────────

interface CompactAddToCartProps {
  productId: number
  isAvailable: boolean
}

export function CompactAddToCart({ productId, isAvailable }: CompactAddToCartProps) {
  const { add } = useCart()
  const [added, setAdded] = useState(false)

  function handleClick(e: React.MouseEvent) {
    e.preventDefault() // card is a link; stop navigation
    if (!isAvailable) return
    add(productId, 1)
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  if (!isAvailable) {
    return (
      <span className="mt-auto text-xs font-bold text-red-500 py-1.5 block">
        {strings.unavailable}
      </span>
    )
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={added ? strings.addedToCart : strings.addToCart}
      className={[
        'mt-auto w-full py-1.5 rounded-lg text-xs font-bold transition-all duration-200',
        added
          ? 'bg-green-100 text-green-700'
          : 'bg-brand-600 hover:bg-brand-700 text-white',
      ].join(' ')}
    >
      {added ? strings.addedToCart : strings.addToCart}
    </button>
  )
}

// ── Full variant: used on the product detail page ─────────────────────────────

interface FullAddToCartProps {
  productId: number
  isAvailable: boolean
}

export function FullAddToCart({ productId, isAvailable }: FullAddToCartProps) {
  const { add } = useCart()
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  function handleAdd() {
    if (!isAvailable) return
    add(productId, qty)
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  if (!isAvailable) {
    return (
      <div className="flex items-center gap-2 mt-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-red-600 bg-red-50 px-4 py-2.5 rounded-xl">
          {strings.unavailable}
        </span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3 mt-2 flex-wrap">
      <QuantityStepper value={qty} onChange={setQty} disabled={!isAvailable} />
      <button
        type="button"
        onClick={handleAdd}
        aria-live="polite"
        className={[
          'flex-1 min-w-[8rem] py-2.5 rounded-xl text-base font-bold transition-all duration-200',
          added
            ? 'bg-green-100 text-green-700'
            : 'bg-brand-600 hover:bg-brand-700 text-white shadow-sm',
        ].join(' ')}
      >
        {added ? strings.addedToCart : strings.addToCart}
      </button>
    </div>
  )
}
