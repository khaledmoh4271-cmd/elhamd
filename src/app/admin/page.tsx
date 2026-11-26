import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatPrice, formatDateTime } from '@/lib/utils'
import { ORDER_STATUSES, type OrderStatusValue } from '@/lib/constants'
import { strings } from '@/lib/strings'
import OrderStatusBadge from './orders/OrderStatusBadge'

export const metadata: Metadata = {
  title: 'لوحة التحكم',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: { status?: string }
}

export default async function AdminRootPage({ searchParams }: PageProps) {
  await requireAdmin()

  const statusRaw =
    typeof searchParams.status === 'string' ? searchParams.status : undefined
  const status =
    statusRaw && (ORDER_STATUSES as readonly string[]).includes(statusRaw)
      ? (statusRaw as OrderStatusValue)
      : undefined

  const [newOrders, totalOrders, totalProducts, orders, recentProducts] =
    await Promise.all([
      prisma.order.count({ where: { status: 'NEW' } }),
      prisma.order.count(),
      prisma.product.count(),
      prisma.order.findMany({
        where: status ? { status } : {},
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { category: true },
      }),
    ])

  const chips: Array<{ value: OrderStatusValue | undefined; label: string }> = [
    { value: undefined, label: strings.adminOrderStatusAll },
    ...ORDER_STATUSES.map((s) => ({
      value: s,
      label: strings.adminOrderStatusLabels[s],
    })),
  ]

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* الملخص */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-sm text-gray-500">طلبات جديدة</p>
          <p className="text-3xl font-black text-brand-600">{newOrders}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-sm text-gray-500">كل الطلبات</p>
          <p className="text-3xl font-black">{totalOrders}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-sm text-gray-500">المنتجات</p>
          <p className="text-3xl font-black">{totalProducts}</p>
        </div>
      </section>

      {/* الطلبات */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-xl font-black">{strings.adminOrdersTitle}</h2>
          <span className="text-sm text-gray-500 bg-gray-100 rounded-full px-3 py-1">
            {orders.length} طلب
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {chips.map((chip) => {
            const active = chip.value === status
            const href = chip.value ? `/admin?status=${chip.value}` : '/admin'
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
      </section>

      {/* آخر المنتجات */}
      <section className="bg-white rounded-xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black">آخر المنتجات</h2>
          <div className="flex gap-3">
            <Link
              href="/admin/products/new"
              className="text-sm bg-brand-600 text-white px-3 py-1.5 rounded-md"
            >
              إضافة منتج
            </Link>
            <Link href="/admin/products" className="text-sm text-brand-600 py-1.5">
              عرض الكل
            </Link>
          </div>
        </div>
        <ul className="divide-y">
          {recentProducts.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between py-3 px-2"
            >
              <span className="font-medium">{p.name}</span>
              <span className="text-sm text-gray-500">{p.category.name}</span>
              <span className="font-bold">{formatPrice(p.price)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}