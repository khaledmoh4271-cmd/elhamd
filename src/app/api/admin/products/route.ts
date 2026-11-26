/**
 * POST /api/admin/products — create a product.
 *
 * Multipart form: name, slug (optional), description, price (EGP), categoryId,
 * isAvailable, isFeatured, optional image, optional removeImage.
 *
 * Reuses the same admin guard, validation and image-upload helpers as the
 * PUT handler in /api/admin/products/[id].
 */
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import {
  guardAdmin,
  parseProductForm,
  validateProductForm,
  handleProductImage,
} from '@/lib/productAdminApi'
import { prisma } from '@/lib/prisma'
import { strings } from '@/lib/strings'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const blocked = await guardAdmin(req)
  if (blocked) return blocked

  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json({ error: strings.adminErrServer }, { status: 400 })
  }

  const f = parseProductForm(formData)
  const v = await validateProductForm(f, {})
  if (Object.keys(v.errors).length > 0) {
    return NextResponse.json({ errors: v.errors }, { status: 400 })
  }

  const img = await handleProductImage(f.imageFile, f.removeImage, '')
  if (!img.ok) return img.response

  try {
    const product = await prisma.product.create({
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

    return NextResponse.json({ id: product.id, slug: product.slug }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/admin/products]', err)
    return NextResponse.json({ error: strings.adminErrServer }, { status: 500 })
  }
}
