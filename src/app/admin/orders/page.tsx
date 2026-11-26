import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatPrice, formatDateTime } from '@/lib/utils'
import { ORDER_STATUSES, type OrderStatusValue } from '@/lib/constants'
import { strings } from '@/lib/strings'
import OrderStatusBadge from './OrderStatusBadge'

export const metadata: Metadata = {
  title: strings.adminOrdersTitle,
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: { status?: string }
}

export default async function AdminOrdersPage({ searchParams }: PageProps) {
  await requireAdmin()

  const statusRaw = typeof searchParams.status === 'string' ? searchParams.status : undefined
  const status =
    statusRaw && (ORDER_STATUSES as readonly string[]).includes(statusRaw)
      ? (statusRaw as OrderStatusValue)
      : undefined

  const where = status ? { status } : {}
  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { items: true },
  })

  const chips: Array<{ value: OrderStatusValue | undefined; label: string }> = [
    { value: undefined, label: strings.adminOrderStatusAll },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: strings.adminOrderStatusLabels[s] })),
  ]

  return (
    <div dir="rtl" className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-2xl font-bold text-gray-800">{strings.adminOrdersTitle}</h1>
        <span className="text-sm text-gray-500 bg-gray-100 rounded-full px-3 py-1">
          {orders.length} طلب
        </span>
      </div>

      {/* Status filter */}
      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => {
          const active = chip.value === status
          const href = chip.value ? `/admin/orders?status=${chip.value}` : '/admin/orders'
          return (
            <Link
              key={chip.label}
              href={href}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                active
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-brand-400'
              }`}
            >
              {chip.label}
            </Link>
          )
        })}
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">
          <p className="text-lg font-medium">{strings.adminOrderNoOrders}</p>
          <p className="text-sm mt-1">{strings.adminOrderNoOrdersHint}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs">
                <tr>
                  <th className="text-right font-medium px-4 py-3">{strings.adminOrderCode}</th>
                  <th className="text-right font-medium px-4 py-3">{strings.adminOrderCustomer}</th>
                  <th className="text-right font-medium px-4 py-3">{strings.adminOrderPhone}</th>
                  <th className="text-right font-medium px-4 py-3">{strings.adminOrderTotal}</th>
                  <th className="text-right font-medium px-4 py-3">{strings.adminOrderStatus}</th>
                  <th className="text-right font-medium px-4 py-3">{strings.adminOrderDate}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-brand-50/40 transition-colors">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-mono tracking-wider text-brand-700 hover:underline"
                        dir="ltr"
                      >
                        {order.publicCode}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-800">{order.customerName}</td>
                    <td className="px-4 py-3 text-gray-700" dir="ltr">
                      {order.phone}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {formatPrice(order.total)}
                    </td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                      {formatDateTime(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
