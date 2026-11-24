import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface LookupRequest {
  productIds: unknown
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: LookupRequest
  try {
    body = (await req.json()) as LookupRequest
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (!Array.isArray(body.productIds)) {
    return NextResponse.json({ error: 'productIds must be an array' }, { status: 400 })
  }

  const ids = body.productIds.filter(
    (id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0,
  )

  if (ids.length === 0) {
    return NextResponse.json({ products: [] })
  }

  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      imagePath: true,
      isAvailable: true,
      category: { select: { name: true } },
    },
  })

  return NextResponse.json({ products })
}
