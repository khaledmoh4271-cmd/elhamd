import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatPrice } from '@/lib/utils'
import { strings } from '@/lib/strings'
import { cairoDayKey, cairoMonthStart } from '@/lib/cairoTime'

export const metadata: Metadata = {
  title: strings.adminSalesTitle,
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

// ── Helpers ────────────────────────────────────────────────────────────────────

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/

/** 'YYYY-MM' in Cairo time for the current instant. */
function currentCairoMonth(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
  }).format(new Date())
}

/** Returns 'YYYY-MM' for the month before the given one. */
function prevMonth(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month - 2, 1))
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
  }).format(d)
}

/** Returns 'YYYY-MM' for the month after the given one. */
function nextMonth(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month, 1))
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
  }).format(d)
}

/** Number of days in a given month (UTC calendar). */
function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/** Formats a 'YYYY-MM-DD' key as 'DD/MM/YYYY'. */
function fmtDate(key: string): string {
  const [y, m, d] = key.split('-')
  return `${d}/${m}/${y}`
}

/** Arabic weekday name for a 'YYYY-MM-DD' key. */
function arabicWeekday(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  return new Intl.DateTimeFormat('ar-EG', {
    timeZone: 'Africa/Cairo',
    weekday: 'long',
  }).format(new Date(Date.UTC(y, m - 1, d, 12)))
}

// ── Page ───────────────────────────────────────────────────────────────────────

interface PageProps {
  searchParams: { month?: string }
}

export default async function AdminSalesPage({ searchParams }: PageProps) {
  await requireAdmin()

  const now = new Date()
  const currentMonth = currentCairoMonth()

  // Validate ?month param
  const rawMonth = typeof searchParams.month === 'string' ? searchParams.month : ''
  const monthParam = MONTH_RE.test(rawMonth) ? rawMonth : currentMonth
  const [yearStr, monthStr] = monthParam.split('-')
  const year = parseInt(yearStr, 10)
  const month = parseInt(monthStr, 10)

  const isCurrentMonth = monthParam === currentMonth

  // Cairo-time boundaries for the queried month
  const monthStart = cairoMonthStart(year, month)
  const nextMonthStart = cairoMonthStart(year < 9999 && month < 12 ? year : year + 1, month < 12 ? month + 1 : 1)

  // Fetch only the fields we need
  const orders = await prisma.order.findMany({
    where: {
      status: { in: ['CONFIRMED', 'DELIVERED'] },
      createdAt: { gte: monthStart, lt: nextMonthStart },
    },
    select: { createdAt: true, total: true },
  })

  // Group by Cairo day key
  const dayMap = new Map<string, { count: number; total: number }>()
  for (const o of orders) {
    const key = cairoDayKey(o.createdAt)
    const existing = dayMap.get(key)
    if (existing) {
      existing.count++
      existing.total += o.total
    } else {
      dayMap.set(key, { count: 1, total: o.total })
    }
  }

  // Build a row for every day in the month up to today (for current month)
  const todayKey = cairoDayKey(now)
  const totalDays = daysInMonth(year, month)
  const pad = (n: number) => String(n).padStart(2, '0')

  const rows: { key: string; count: number; total: number }[] = []
  for (let d = 1; d <= totalDays; d++) {
    const key = `${year}-${pad(month)}-${pad(d)}`
    // Skip future days when viewing the current month
    if (isCurrentMonth && key > todayKey) continue
    const data = dayMap.get(key)
    rows.push({ key, count: data?.count ?? 0, total: data?.total ?? 0 })
  }
  // Newest day first
  rows.reverse()

  // Totals
  const grandTotal = orders.reduce((s, o) => s + o.total, 0)
  const grandCount = orders.length
  const daysWithSales = rows.filter((r) => r.count > 0).length
  const dailyAvg = daysWithSales > 0 ? Math.round(grandTotal / daysWithSales) : 0

  // Month label with Latin digits
  const monthLabel = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    timeZone: 'Africa/Cairo',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(year, month - 1, 15)))

  const prevMonthParam = prevMonth(year, month)
  const nextMonthParam = nextMonth(year, month)

  return (
    <div dir="rtl" className="space-y-5">
      {/* Header + month navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-800">{strings.adminSalesTitle}</h1>
        <div className="flex items-center gap-2">
          <Link
            href={`/admin/sales?month=${prevMonthParam}`}
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-white border border-gray-200 text-gray-600 hover:border-brand-400 shadow-sm transition-colors"
          >
            {strings.adminSalesPrevMonth}
          </Link>
          <span className="text-sm font-bold text-gray-700 px-1">{monthLabel}</span>
          {!isCurrentMonth && (
            <Link
              href={`/admin/sales?month=${nextMonthParam}`}
              className="px-3 py-1.5 rounded-lg text-sm font-medium bg-white border border-gray-200 text-gray-600 hover:border-brand-400 shadow-sm transition-colors"
            >
              {strings.adminSalesNextMonth}
            </Link>
          )}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-sm text-gray-500">{strings.adminSalesMonthTotal}</p>
          <p className="text-2xl font-black text-brand-600">{formatPrice(grandTotal)}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-sm text-gray-500">{strings.adminSalesMonthOrders}</p>
          <p className="text-3xl font-black text-gray-900">{grandCount}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-sm text-gray-500">{strings.adminSalesDailyAvg}</p>
          <p className="text-2xl font-black text-gray-700">{formatPrice(dailyAvg)}</p>
        </div>
      </div>

      {/* Daily table */}
      {rows.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">
          <p className="text-lg font-medium">{strings.adminSalesNoData}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs">
                <tr>
                  <th className="text-right font-medium px-4 py-3">{strings.adminSalesColDate}</th>
                  <th className="text-right font-medium px-4 py-3">{strings.adminSalesColOrders}</th>
                  <th className="text-right font-medium px-4 py-3">{strings.adminSalesColTotal}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row) => {
                  const isToday = row.key === todayKey
                  return (
                    <tr
                      key={row.key}
                      className={isToday ? 'bg-brand-50/60 font-medium' : 'hover:bg-gray-50/60'}
                    >
                      <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                        <span className="text-gray-400 text-xs ml-1">
                          {arabicWeekday(row.key)}
                        </span>{' '}
                        {fmtDate(row.key)}
                        {isToday && (
                          <span className="mr-1.5 text-xs text-brand-600 font-bold">(اليوم)</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-800">
                        {row.count === 0 ? (
                          <span className="text-gray-300">—</span>
                        ) : (
                          row.count
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-800">
                        {row.total === 0 ? (
                          <span className="text-gray-300">—</span>
                        ) : (
                          formatPrice(row.total)
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot className="border-t-2 border-gray-200 bg-gray-50">
                <tr className="font-bold">
                  <td className="px-4 py-3 text-gray-700">{strings.adminSalesColTotals}</td>
                  <td className="px-4 py-3 text-gray-900">{grandCount}</td>
                  <td className="px-4 py-3 text-brand-600">{formatPrice(grandTotal)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
