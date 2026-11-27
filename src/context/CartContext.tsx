'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

// ── Types ──────────────────────────────────────────────────────────────────────

export interface CartLine {
  productId: number
  quantity: number
}

interface CartContextValue {
  lines: CartLine[]
  itemCount: number
  hydrated: boolean
  add: (productId: number, quantity?: number) => void
  setQuantity: (productId: number, quantity: number) => void
  remove: (productId: number) => void
  clear: () => void
}

// ── Constants ──────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'alhamd-cart-v1'
const MAX_LINES = 30
const MIN_QTY = 1
const MAX_QTY = 20

// ── Validation ─────────────────────────────────────────────────────────────────

function isValidLine(item: unknown): item is CartLine {
  if (!item || typeof item !== 'object') return false
  const o = item as Record<string, unknown>
  return (
    typeof o.productId === 'number' &&
    Number.isInteger(o.productId) &&
    o.productId > 0 &&
    typeof o.quantity === 'number' &&
    Number.isInteger(o.quantity) &&
    o.quantity >= MIN_QTY &&
    o.quantity <= MAX_QTY
  )
}

function clampQty(qty: number): number {
  return Math.min(MAX_QTY, Math.max(MIN_QTY, Math.round(qty)))
}

function loadFromStorage(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(isValidLine)
      .slice(0, MAX_LINES)
      .map((l) => ({ productId: l.productId, quantity: clampQty(l.quantity) }))
  } catch {
    return []
  }
}

function saveToStorage(lines: CartLine[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
  } catch {
    // ignore storage quota errors
  }
}

// ── Context ────────────────────────────────────────────────────────────────────

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  // Start with empty lines to avoid hydration mismatch; load from storage in effect
  const [lines, setLines] = useState<CartLine[]>([])
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setLines(loadFromStorage())
    setHydrated(true)
  }, [])

  // Persist on every change, but only after hydration
  useEffect(() => {
    if (hydrated) saveToStorage(lines)
  }, [lines, hydrated])

  const add = useCallback((productId: number, quantity = 1) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === productId)
      if (existing) {
        return prev.map((l) =>
          l.productId === productId
            ? { ...l, quantity: clampQty(l.quantity + quantity) }
            : l,
        )
      }
      if (prev.length >= MAX_LINES) return prev
      return [...prev, { productId, quantity: clampQty(quantity) }]
    })
  }, [])

  const setQuantity = useCallback((productId: number, quantity: number) => {
    const clamped = clampQty(quantity)
    setLines((prev) =>
      prev.map((l) => (l.productId === productId ? { ...l, quantity: clamped } : l)),
    )
  }, [])

  const remove = useCallback((productId: number) => {
    setLines((prev) => prev.filter((l) => l.productId !== productId))
  }, [])

  const clear = useCallback(() => {
    setLines([])
  }, [])

  const itemCount = useMemo(() => lines.reduce((sum, l) => sum + l.quantity, 0), [lines])

  const value = useMemo(
    () => ({ lines, itemCount, hydrated, add, setQuantity, remove, clear }),
    [lines, itemCount, hydrated, add, setQuantity, remove, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
