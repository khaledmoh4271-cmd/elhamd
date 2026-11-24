'use client'

import { useEffect } from 'react'
import { useCart } from '@/context/CartContext'

/**
 * Mounts on the order confirmation page and clears the cart once.
 * This runs client-side so the server doesn't need to know about cart state.
 */
export default function ClearCartOnLoad() {
  const { clear } = useCart()
  useEffect(() => {
    clear()
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
