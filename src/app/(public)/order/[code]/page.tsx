import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getSiteSettings } from '@/lib/site-settings'
import { formatPrice } from '@/lib/utils'
import { strings } from '@/lib/strings'
import { buildOrderWhatsAppUrl } from '@/lib/whatsapp'
import ClearCartOnLoad from './ClearCartOnLoad'

export const dynamic = 'force-dynamic'

// Always noindex — confirmation pages should not be crawled
export const metadata: Metadata = {
  title: strings.orderConfirmTitle,
  robots: { index: false, follow: false },
}

interface Props {
  params: { code: string }
}

export default async function OrderPage({ params }: Props) {
  const [order, settings] = await Promise.all([
    prisma.order.findUnique({
      where: { publicCode: params.code },
      include: { items: true },
    }),
    getSiteSettings(),
  ])

  if (!order) notFound()

  const waUrl = buildOrderWhatsAppUrl(settings.whatsapp, {
    publicCode: order.publicCode,
    customerName: order.customerName,
    phone: order.phone,
    address: order.address,
    notes: order.notes,
    total: order.total,
    items: order.items.map((item) => ({
      productName: item.productName,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
    })),
  })

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      {/* Client component clears the cart after successful order */}
      <ClearCartOnLoad />

      {/* Success header */}
      <div className="text-center mb-8">
        <div className="text-6xl mb-4">🎉</div>
        <h1 className="text-3xl font-black text-gray-900 mb-2">{strings.orderConfirmTitle}</h1>
        <p className="text-gray-500">{strings.orderConfirmSubtitle}</p>
      </div>

      {/* Important notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 text-sm text-amber-800">
        <p className="font-bold mb-1">⚠️ تنبيه مهم</p>
        <p>{strings.orderConfirmNotice}</p>
      </div>

      {/* WhatsApp button */}
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-3 w-full py-4 bg-green-600 hover:bg-green-500 text-white font-black text-lg rounded-2xl transition-colors shadow-md mb-8"
      >
        <svg className="w-6 h-6 shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
        </svg>
        {strings.orderSendWhatsapp}
      </a>

      {/* Order details */}
      <div className="space-y-4">
        {/* Order code */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <p className="text-xs text-gray-400 mb-1">{strings.orderCode}</p>
          <p className="font-black text-gray-900 font-mono tracking-wider text-lg" dir="ltr">
            {order.publicCode}
          </p>
        </div>

        {/* Items */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <h2 className="font-bold text-gray-700 mb-3">{strings.orderItems}</h2>
          <ul className="space-y-2">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between text-sm text-gray-700">
                <span>
                  {item.productName} × {item.quantity}
                </span>
                <span className="font-bold">{formatPrice(item.unitPrice * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="border-t border-gray-100 mt-3 pt-3 flex justify-between font-black text-gray-900">
            <span>{strings.cartTotal}</span>
            <span className="text-brand-600">{formatPrice(order.total)}</span>
          </div>
        </div>

        {/* Customer details */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <h2 className="font-bold text-gray-700 mb-3">{strings.orderCustomerDetails}</h2>
          <dl className="space-y-1.5 text-sm">
            <div className="flex gap-2">
              <dt className="text-gray-400 w-20 shrink-0">{strings.checkoutCustomerName}</dt>
              <dd className="text-gray-800 font-medium">{order.customerName}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-gray-400 w-20 shrink-0">{strings.checkoutPhone}</dt>
              <dd className="text-gray-800 font-medium" dir="ltr">{order.phone}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-gray-400 w-20 shrink-0">{strings.checkoutAddress}</dt>
              <dd className="text-gray-800 font-medium">{order.address}</dd>
            </div>
            {order.notes && (
              <div className="flex gap-2">
                <dt className="text-gray-400 w-20 shrink-0">{strings.checkoutNotes}</dt>
                <dd className="text-gray-800 font-medium">{order.notes}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </div>
  )
}
