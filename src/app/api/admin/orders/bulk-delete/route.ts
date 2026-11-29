/**
 * POST /api/admin/orders/bulk-delete
 *
 * Deletes all CONFIRMED or DELIVERED orders created within a Cairo-time
 * period. The date range is computed server-side from the `period` key —
 * no order IDs are accepted from the client.
 *
 * Body: { period: 'today-sales' | 'month-sales' }
 */
import { NextRequest, NextResponse } from 'next/server'
import { guardAdmin } from '@/lib/adminApi'
import { prisma } from '@/lib/prisma'
import { strings } from '@/lib/strings'
import { startOfCairoDay, startOfCairoMonth } from '@/lib/cairoTime'

const ALLOWED_PERIODS = ['today-sales', 'month-sales'] as const
type BulkPeriod = (typeof ALLOWED_PERIODS)[number]

function isBulkPeriod(v: unknown): v is BulkPeriod {
  return typeof v === 'string' && (ALLOWED_PERIODS as readonly string[]).includes(v)
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const blocked = await guardAdmin(req)
  if (blocked) return blocked

  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: strings.adminErrServer }, { status: 400 })
  }

  if (!isBulkPeriod(body.period)) {
    return NextResponse.json({ error: 'period must be today-sales or month-sales' }, { status: 400 })
  }

  const period = body.period
  const gte = period === 'today-sales' ? startOfCairoDay() : startOfCairoMonth()

  const orderWhere = {
    createdAt: { gte },
    status: { in: ['CONFIRMED', 'DELIVERED'] as ('CONFIRMED' | 'DELIVERED')[] },
  }

  try {
    const [, deleteResult] = await prisma.$transaction([
      prisma.orderItem.deleteMany({ where: { order: orderWhere } }),
      prisma.order.deleteMany({ where: orderWhere }),
    ])

    return NextResponse.json({ ok: true, deleted: deleteResult.count })
  } catch (e) {
    console.error('POST /api/admin/orders/bulk-delete failed:', e)
    return NextResponse.json({ error: strings.adminErrServer }, { status: 500 })
  }
}
