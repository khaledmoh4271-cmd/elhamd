import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatPrice, formatDateTime } from '@/lib/utils'
import { ORDER_STATUSES, type OrderStatusValue } from '@/lib/constants'
import { strings } from '@/lib/strings'
import type { Prisma } from '@prisma/client'
import { startOfCairoDay, startOfCairoMonth } from '@/lib/cairoTime'
import OrderStatusBadge from './OrderStatusBadge'
import DeleteOrderButton from './DeleteOrderButton'
import BulkDeleteButton from './BulkDeleteButton'

export const metadata: Metadata = {
  title: strings.adminOrdersTitle,
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

// ── Period filter keys ─────────────────────────────────────────────────────────

const PERIOD_KEYS = ['today-orders', 'month-orders', 'today-sales', 'month-sales'] as const
type PeriodKey = (typeof PERIOD_KEYS)[number]

const PERIOD_LABELS: Record<PeriodKey, string> = {
  'today-orders': 'أوردرات اليوم',
  'month-orders': 'أوردرات الشهر',
  'today-sales': 'مبيعات اليوم',
  'month-sales': 'مبيعات الشهر',
}

function isPeriodKey(v: unknown): v is PeriodKey {
  return typeof v === 'string' && (PERIOD_KEYS as readonly string[]).includes(v)
}

interface PageProps {
  searchParams: { status?: string; period?: string }
}

export default async function AdminOrdersPage({ searchParams }: PageProps) {
  await requireAdmin()

  const statusRaw = typeof searchParams.status === 'string' ? searchParams.status : undefined
  const status =
    statusRaw && (ORDER_STATUSES as readonly string[]).includes(statusRaw)
      ? (statusRaw as OrderStatusValue)
      : undefined
  const period = isPeriodKey(searchParams.period) ? searchParams.period : undefined

  // Cairo-time boundaries (used by both the stats and the period filter)
  const todayStart = startOfCairoDay()
  const monthStart = startOfCairoMonth()

  // Table query: period filter combined with the status chip
  const and: Prisma.OrderWhereInput[] = []
  if (status) and.push({ status })
  if (period === 'today-orders') {
    and.push({ createdAt: { gte: todayStart }, status: { not: 'CANCELLED' } })
  } else if (period === 'month-orders') {
    and.push({ createdAt: { gte: monthStart }, status: { not: 'CANCELLED' } })
  } else if (period === 'today-sales') {
    and.push({ createdAt: { gte: todayStart }, status: { in: ['CONFIRMED', 'DELIVERED'] } })
  } else if (period === 'month-sales') {
    and.push({ createdAt: { gte: monthStart }, status: { in: ['CONFIRMED', 'DELIVERED'] } })
  }
  const where: Prisma.OrderWhereInput = and.length ? { AND: and } : {}

  // Stats queries are independent of the status/period filters
  const [orders, todayOrders, monthOrders, todaySalesAgg, monthSalesAgg] =
    await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: { items: true },
      }),
      prisma.order.count({
        where: {
          createdAt: { gte: todayStart },
          status: { not: 'CANCELLED' },
        },
      }),
      prisma.order.count({
        where: {
          createdAt: { gte: monthStart },
          status: { not: 'CANCELLED' },
        },
      }),
      prisma.order.aggregate({
        where: {
          createdAt: { gte: todayStart },
          status: { in: ['CONFIRMED', 'DELIVERED'] },
        },
        _sum: { total: true },
      }),
      prisma.order.aggregate({
        where: {
          createdAt: { gte: monthStart },
          status: { in: ['CONFIRMED', 'DELIVERED'] },
        },
        _sum: { total: true },
      }),
    ])

  const todaySales = todaySalesAgg._sum.total ?? 0
  const monthSales = monthSalesAgg._sum.total ?? 0
  const filteredTotal = orders.reduce((sum, o) => sum + o.total, 0)

  // ── URL builders (chips preserve ?period, cards preserve ?status) ──────────

  function chipHref(chipStatus: OrderStatusValue | undefined): string {
    const params = new URLSearchParams()
    if (chipStatus) params.set('status', chipStatus)
    if (period) params.set('period', period)
    const qs = params.toString()
    return qs ? `/admin/orders?${qs}` : '/admin/orders'
  }

  function periodHref(key: PeriodKey): string {
    const params = new URLSearchParams({ period: key })
    if (status) params.set('status', status)
    return `/admin/orders?${params.toString()}`
  }

  const clearPeriodHref = status ? `/admin/orders?status=${status}` : '/admin/orders'

  const chips: Array<{ value: OrderStatusValue | undefined; label: string }> = [
    { value: undefined, label: strings.adminOrderStatusAll },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: strings.adminOrderStatusLabels[s] })),
  ]

  // ── Stat card themes ─────────────────────────────────────────────────────────

  interface CardConfig {
    key: PeriodKey
    active: string
    inactive: string
    value: string
    isSales: boolean
  }

  const cards: CardConfig[] = [
    {
      key: 'today-orders',
      active: 'bg-blue-600 border-blue-600 text-white',
      inactive: 'bg-blue-50 border-blue-200 text-blue-700',
      value: String(todayOrders),
      isSales: false,
    },
    {
      key: 'month-orders',
      active: 'bg-purple-600 border-purple-600 text-white',
      inactive: 'bg-purple-50 border-purple-200 text-purple-700',
      value: String(monthOrders),
      isSales: false,
    },
    {
      key: 'today-sales',
      active: 'bg-green-600 border-green-600 text-white',
      inactive: 'bg-green-50 border-green-200 text-green-700',
      value: formatPrice(todaySales),
      isSales: true,
    },
    {
      key: 'month-sales',
      active: 'bg-amber-500 border-amber-500 text-white',
      inactive: 'bg-amber-50 border-amber-300 text-amber-700',
      value: formatPrice(monthSales),
      isSales: true,
    },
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

      {/* Stats cards — clickable period filters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((card) => {
          const isActive = period === card.key
          const theme = isActive ? card.active : card.inactive
          const body = (
            <>
              <p
                className={`text-sm font-medium ${
                  isActive ? 'text-white/80' : 'opacity-80'
                }`}
              >
                {PERIOD_LABELS[card.key]}
              </p>
              <p
                className={`${card.isSales ? 'text-2xl' : 'text-3xl'} font-black mt-1`}
              >
                {card.value}
              </p>
            </>
          )

          if (isActive) {
            return (
              <div
                key={card.key}
                className={`rounded-xl shadow-sm p-5 border ${theme} relative`}
              >
                {body}
                <Link
                  href={clearPeriodHref}
                  className="absolute top-2 left-2 text-xs font-medium text-white/80 hover:text-white underline"
                >
                  عرض الكل
                </Link>
              </div>
            )
          }

          return (
            <Link
              key={card.key}
              href={periodHref(card.key)}
              className={`rounded-xl shadow-sm p-5 border ${theme} block transition-colors hover:shadow-md`}
            >
              {body}
            </Link>
          )
        })}
      </div>

      {/* Status filter — chips preserve the active period */}
      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => {
          const active = chip.value === status
          return (
            <Link
              key={chip.label}
              href={chipHref(chip.value)}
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

      {/* Period summary */}
      {period && (
        <div className="flex items-center gap-3 flex-wrap text-sm text-gray-600">
          <p>
            {PERIOD_LABELS[period]} — عدد الطلبات: {orders.length}
            {(period === 'today-sales' || period === 'month-sales') && (
              <> — الإجمالي: {formatPrice(filteredTotal)}</>
            )}
          </p>
          {(period === 'today-sales' || period === 'month-sales') &&
            !status &&
            orders.length > 0 && (
              <BulkDeleteButton
                period={period}
                count={orders.length}
                totalFormatted={formatPrice(filteredTotal)}
              />
            )}
        </div>
      )}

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
                  <th className="text-right font-medium px-4 py-3">إجراءات</th>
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
                    <td className="px-4 py-3">
                      <DeleteOrderButton
                        compact
                        orderId={order.id}
                        publicCode={order.publicCode}
                      />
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
