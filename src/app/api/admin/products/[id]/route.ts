/**
 * PUT    /api/admin/products/[id] — full update of a product
 * DELETE /api/admin/products/[id] — delete a product (only if no order items)
 * PATCH  /api/admin/products/[id] — toggle isAvailable or isFeatured
 *
 * Field/slug/image validation and the image-upload orchestration are shared
 * with the create route via @/lib/productAdminApi.
 */
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import {
  guardAdmin,
  badIdResponse,
  parseProductForm,
  validateProductForm,
  handleProductImage,
} from '@/lib/productAdminApi'
import { deleteUpload } from '@/lib/upload'
import { prisma } from '@/lib/prisma'
import { strings } from '@/lib/strings'

type Params = { params: { id: string } }

// ── PATCH: toggle fields ───────────────────────────────────────────────────────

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

  const data: { isAvailable?: boolean; isFeatured?: boolean } = {}
  if (typeof body.isAvailable === 'boolean') data.isAvailable = body.isAvailable
  if (typeof body.isFeatured === 'boolean') data.isFeatured = body.isFeatured

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
  }

  const product = await prisma.product.update({ where: { id }, data })
  revalidatePath('/')
  revalidatePath('/products')
  revalidatePath(`/products/${product.slug}`)

  return NextResponse.json({ ok: true })
}

// ── PUT: full update ───────────────────────────────────────────────────────────

export async function PUT(req: NextRequest, { params }: Params): Promise<NextResponse> {
  const blocked = await guardAdmin(req)
  if (blocked) return blocked

  const id = parseInt(params.id, 10)
  if (isNaN(id)) return badIdResponse()

  const existing = await prisma.product.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json({ error: strings.adminErrServer }, { status: 400 })
  }

  const f = parseProductForm(formData)
  const v = await validateProductForm(f, { existingSlug: existing.slug })
  if (Object.keys(v.errors).length > 0) {
    return NextResponse.json({ errors: v.errors }, { status: 400 })
  }

  const img = await handleProductImage(f.imageFile, f.removeImage, existing.imagePath)
  if (!img.ok) return img.response

  try {
    const product = await prisma.product.update({
      where: { id },
      data: {
        name: v.name,
        slug: v.slug,
        description: v.description,
        price: v.piasters,
        oldPrice: v.oldPricePiasters,
        imagePath: img.imagePath,
        categoryId: v.categoryId,
        isAvailable: v.isAvailable,
        isFeatured: v.isFeatured,
      },
    })

    revalidatePath('/')
    revalidatePath('/products')
    revalidatePath(`/products/${product.slug}`)
    if (product.slug !== existing.slug) revalidatePath(`/products/${existing.slug}`)

    return NextResponse.json({ id: product.id, slug: product.slug })
  } catch (err) {
    console.error('[PUT /api/admin/products/[id]]', err)
    return NextResponse.json({ error: strings.adminErrServer }, { status: 500 })
  }
}

// ── DELETE ─────────────────────────────────────────────────────────────────────

export async function DELETE(req: NextRequest, { params }: Params): Promise<NextResponse> {
  const blocked = await guardAdmin(req)
  if (blocked) return blocked

  const id = parseInt(params.id, 10)
  if (isNaN(id)) return badIdResponse()

  const product = await prisma.product.findUnique({
    where: { id },
    include: { _count: { select: { orderItems: true } } },
  })
  if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (product._count.orderItems > 0) {
    return NextResponse.json({ error: strings.adminDeleteHasOrders }, { status: 409 })
  }

  await prisma.product.delete({ where: { id } })

  if (product.imagePath) {
    deleteUpload(product.imagePath)
  }

  revalidatePath('/')
  revalidatePath('/products')
  revalidatePath(`/products/${product.slug}`)

  return NextResponse.json({ ok: true })
}
