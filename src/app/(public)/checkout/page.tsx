'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/context/CartContext'
import { formatPrice } from '@/lib/utils'
import { strings } from '@/lib/strings'

interface FreshProduct {
  id: number
  name: string
  price: number
  isAvailable: boolean
}

interface FieldErrors {
  customerName?: string
  phone?: string
  address?: string
  notes?: string
  items?: string
  _form?: string
}

export default function CheckoutPage() {
  const { lines, clear, hydrated } = useCart()
  const router = useRouter()

  const [products, setProducts] = useState<FreshProduct[]>([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  // Form refs — controlled via native refs to avoid re-render on each keystroke
  const nameRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const addressRef = useRef<HTMLTextAreaElement>(null)
  const notesRef = useRef<HTMLTextAreaElement>(null)
  const honeypotRef = useRef<HTMLInputElement>(null)

  // Set to true once an order is saved, so the empty-cart redirect below
  // does not send the customer to /cart instead of the order page
  const orderPlacedRef = useRef(false)

  // Redirect to cart if cart is empty — only after hydration
  useEffect(() => {
    if (!hydrated) return
    if (orderPlacedRef.current) return
    if (lines.length === 0) {
      router.replace('/cart')
    }
  }, [hydrated, lines.length, router])

  useEffect(() => {
    if (!hydrated) return
    if (lines.length === 0) return
    fetch('/api/cart/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productIds: lines.map((l) => l.productId) }),
    })
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((data: { products?: FreshProduct[] }) => setProducts(data.products ?? []))
      .catch(() => {})
      .finally(() => setLoadingProducts(false))
  }, [hydrated, lines])

  const productMap = new Map(products.map((p) => [p.id, p]))

  const orderTotal = lines.reduce((sum, l) => {
    const p = productMap.get(l.productId)
    if (!p || !p.isAvailable) return sum
    return sum + p.price * l.quantity
  }, 0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setFieldErrors({})

    const payload = {
      customerName: nameRef.current?.value ?? '',
      phone: phoneRef.current?.value ?? '',
      address: addressRef.current?.value ?? '',
      notes: notesRef.current?.value ?? '',
      website: honeypotRef.current?.value ?? '', // honeypot
      items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
    }

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = (await res.json()) as
        | { publicCode: string }
        | { errors: FieldErrors }
        | { error: string }

      if (res.status === 201 && 'publicCode' in data) {
        orderPlacedRef.current = true
        clear()
        router.push(`/order/${data.publicCode}`)
        return
      }

      if (res.status === 429 && 'error' in data) {
        setFieldErrors({ _form: data.error })
        return
      }

      if ('errors' in data) {
        setFieldErrors(data.errors)
        return
      }

      if ('error' in data) {
        setFieldErrors({ _form: data.error })
        return
      }
    } catch {
      setFieldErrors({ _form: strings.errServerError })
    } finally {
      setSubmitting(false)
    }
  }

  if (!hydrated || (loadingProducts && lines.length > 0)) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center text-gray-400">
        {strings.loading}
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-black text-gray-800 mb-6">{strings.checkoutTitle}</h1>

      {/* Order summary */}
      <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6">
        <h2 className="font-bold text-gray-700 mb-3">{strings.checkoutOrderSummary}</h2>
        <ul className="space-y-2">
          {lines.map((line) => {
            const p = productMap.get(line.productId)
            return (
              <li key={line.productId} className="flex justify-between text-sm text-gray-700">
                <span>
                  {p?.name ?? `منتج #${line.productId}`} × {line.quantity}
                </span>
                <span className="font-bold">
                  {p ? formatPrice(p.price * line.quantity) : '—'}
                </span>
              </li>
            )
          })}
        </ul>
        <div className="border-t border-gray-100 mt-3 pt-3 flex justify-between font-black text-gray-900">
          <span>{strings.cartTotal}</span>
          <span className="text-brand-600">{formatPrice(orderTotal)}</span>
        </div>
      </section>

      {/* Customer form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Global error */}
        {fieldErrors._form && (
          <p className="text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg" role="alert" aria-live="polite">
            {fieldErrors._form}
          </p>
        )}

        {/* Honeypot — visually hidden, should stay empty */}
        <div className="absolute -left-[9999px] aria-hidden" aria-hidden="true">
          <input
            ref={honeypotRef}
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        {/* Customer name */}
        <div>
          <label htmlFor="customerName" className="block text-sm font-bold text-gray-700 mb-1">
            {strings.checkoutCustomerName} <span className="text-red-500">*</span>
          </label>
          <input
            ref={nameRef}
            id="customerName"
            type="text"
            autoComplete="name"
            placeholder={strings.checkoutNamePlaceholder}
            aria-describedby={fieldErrors.customerName ? 'customerName-error' : undefined}
            aria-invalid={!!fieldErrors.customerName}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white"
          />
          {fieldErrors.customerName && (
            <p id="customerName-error" className="text-xs text-red-600 mt-1" role="alert">
              {fieldErrors.customerName}
            </p>
          )}
        </div>

        {/* Phone */}
        <div>
          <label htmlFor="phone" className="block text-sm font-bold text-gray-700 mb-1">
            {strings.checkoutPhone} <span className="text-red-500">*</span>
          </label>
          <input
            ref={phoneRef}
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder={strings.checkoutPhonePlaceholder}
            dir="ltr"
            aria-describedby={fieldErrors.phone ? 'phone-error' : undefined}
            aria-invalid={!!fieldErrors.phone}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white"
          />
          {fieldErrors.phone && (
            <p id="phone-error" className="text-xs text-red-600 mt-1" role="alert">
              {fieldErrors.phone}
            </p>
          )}
        </div>

        {/* Address */}
        <div>
          <label htmlFor="address" className="block text-sm font-bold text-gray-700 mb-1">
            {strings.checkoutAddress} <span className="text-red-500">*</span>
          </label>
          <textarea
            ref={addressRef}
            id="address"
            rows={3}
            autoComplete="street-address"
            placeholder={strings.checkoutAddressPlaceholder}
            aria-describedby={fieldErrors.address ? 'address-error' : undefined}
            aria-invalid={!!fieldErrors.address}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white resize-none"
          />
          {fieldErrors.address && (
            <p id="address-error" className="text-xs text-red-600 mt-1" role="alert">
              {fieldErrors.address}
            </p>
          )}
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="notes" className="block text-sm font-bold text-gray-700 mb-1">
            {strings.checkoutNotes}
          </label>
          <textarea
            ref={notesRef}
            id="notes"
            rows={2}
            placeholder={strings.checkoutNotesPlaceholder}
            aria-describedby={fieldErrors.notes ? 'notes-error' : undefined}
            aria-invalid={!!fieldErrors.notes}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white resize-none"
          />
          {fieldErrors.notes && (
            <p id="notes-error" className="text-xs text-red-600 mt-1" role="alert">
              {fieldErrors.notes}
            </p>
          )}
        </div>

        {/* Items error */}
        {fieldErrors.items && (
          <p className="text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg" role="alert">
            {fieldErrors.items}
          </p>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-4 bg-brand-600 hover:bg-brand-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-black rounded-2xl text-lg transition-colors shadow-sm"
          aria-busy={submitting}
        >
          {submitting ? strings.checkoutSubmitting : strings.checkoutSubmit}
        </button>
      </form>
    </div>
  )
}
