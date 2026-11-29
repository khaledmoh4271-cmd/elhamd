/**
 * PATCH  /api/admin/orders/[id] — update an order's status.
 * DELETE /api/admin/orders/[id] — permanently delete an order and its items.
 *
 * Reuses the same isAdmin + checkOrigin guard as the products API
 * (@/lib/adminApi). Body: { status: 'NEW' | 'CONFIRMED' | 'DELIVERED' | 'CANCELLED' }.
 */
import { NextRequest, NextResponse } from 'next/server'
import { OrderStatus } from '@prisma/client'
import { guardAdmin, badIdResponse } from '@/lib/adminApi'
import { prisma } from '@/lib/prisma'
import { strings } from '@/lib/strings'

const VALID_STATUSES: ReadonlyArray<OrderStatus> = Object.values(OrderStatus)

type Params = { params: { id: string } }

export async function PATCH(req: NextRequest, { params }: Params): Promise<NextResponse> {
  const blocked = await guardAdmin(req)
  if (blocked) return blocked

  const id = parseInt(params.id, 10)
  if (isNaN(id)) return badIdResponse()

  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: strings.adminErrServer }, { status: 400 })
  }

  const status = body.status
  if (
    typeof status !== 'string' ||
    !VALID_STATUSES.includes(status as OrderStatus)
  ) {
    return NextResponse.json({ error: strings.adminErrStatusInvalid }, { status: 400 })
  }

  const existing = await prisma.order.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ error: strings.adminErrOrderNotFound }, { status: 404 })
  }

  const order = await prisma.order.update({
    where: { id },
    data: { status: status as OrderStatus },
  })

  return NextResponse.json({ ok: true, status: order.status })
}

export async function DELETE(req: NextRequest, { params }: Params): Promise<NextResponse> {
  const blocked = await guardAdmin(req)
  if (blocked) return blocked

  const id = parseInt(params.id, 10)
  if (isNaN(id)) return badIdResponse()

  const existing = await prisma.order.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ error: strings.adminErrOrderNotFound }, { status: 404 })
  }

  try {
    await prisma.$transaction([
      prisma.orderItem.deleteMany({ where: { orderId: id } }),
      prisma.order.delete({ where: { id } }),
    ])
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('DELETE /api/admin/orders/[id] failed:', e)
    return NextResponse.json({ error: strings.adminErrServer }, { status: 500 })
  }
}
