import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatPrice, formatDateTime } from '@/lib/utils'
import { strings } from '@/lib/strings'
import OrderStatusBadge from '../OrderStatusBadge'
import OrderStatusChanger from '../OrderStatusChanger'
import DeleteOrderButton from '../DeleteOrderButton'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: strings.adminOrdersTitle,
  robots: { index: false, follow: false },
}

interface PageProps {
  params: { id: string }
}

export default async function AdminOrderDetailPage({ params }: PageProps) {
  await requireAdmin()

  const id = parseInt(params.id, 10)
  if (isNaN(id)) notFound()

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { orderBy: { id: 'asc' } } },
  })

  if (!order) notFound()

  return (
    <div dir="rtl" className="space-y-4">
      {/* Back link */}
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        {strings.adminOrderBackToOrders}
      </Link>

      {/* Header: code + status */}
      <div className="bg-white rounded-xl shadow-sm p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-gray-400 mb-1">{strings.adminOrderCode}</p>
          <p className="font-black text-gray-900 font-mono tracking-wider text-lg" dir="ltr">
            {order.publicCode}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <span className="text-xs text-gray-400">{formatDateTime(order.createdAt)}</span>
          <DeleteOrderButton
            orderId={order.id}
            publicCode={order.publicCode}
            redirectTo="/admin/orders"
          />
        </div>
      </div>

      {/* Status changer */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <OrderStatusChanger orderId={order.id} currentStatus={order.status} />
      </div>

      {/* Items */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <h2 className="font-bold text-gray-700 mb-3">{strings.adminOrderItems}</h2>
        <ul className="space-y-2">
          {order.items.map((item) => (
            <li
              key={item.id}
              className="flex justify-between text-sm text-gray-700 gap-2"
            >
              <span>
                {item.productName} <span className="text-gray-400">× {item.quantity}</span>
              </span>
              <span className="font-bold whitespace-nowrap">
                {formatPrice(item.unitPrice * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <div className="border-t border-gray-100 mt-3 pt-3 flex justify-between font-black text-gray-900">
          <span>{strings.adminOrderTotal}</span>
          <span className="text-brand-600">{formatPrice(order.total)}</span>
        </div>
      </div>

      {/* Customer details */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <h2 className="font-bold text-gray-700 mb-3">{strings.orderCustomerDetails}</h2>
        <dl className="space-y-1.5 text-sm">
          <div className="flex gap-2">
            <dt className="text-gray-400 w-20 shrink-0">{strings.adminOrderCustomer}</dt>
            <dd className="text-gray-800 font-medium">{order.customerName}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-gray-400 w-20 shrink-0">{strings.adminOrderPhone}</dt>
            <dd className="text-gray-800 font-medium" dir="ltr">
              {order.phone}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-gray-400 w-20 shrink-0">{strings.adminOrderAddress}</dt>
            <dd className="text-gray-800 font-medium">{order.address}</dd>
          </div>
          {order.notes && (
            <div className="flex gap-2">
              <dt className="text-gray-400 w-20 shrink-0">{strings.adminOrderNotes}</dt>
              <dd className="text-gray-800 font-medium">{order.notes}</dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  )
}
