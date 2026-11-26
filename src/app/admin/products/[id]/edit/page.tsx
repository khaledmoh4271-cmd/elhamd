import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { strings } from '@/lib/strings'
import ProductForm from '../../ProductForm'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: strings.adminEditProductTitle,
  robots: { index: false, follow: false },
}

interface PageProps {
  params: { id: string }
}

export default async function EditProductPage({ params }: PageProps) {
  await requireAdmin()

  const id = parseInt(params.id, 10)
  if (isNaN(id)) notFound()

  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      select: { id: true, name: true },
    }),
  ])

  if (!product) notFound()

  return (
    <div dir="rtl" className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-800">{strings.adminEditProductTitle}</h1>
      <ProductForm
        mode="edit"
        productId={product.id}
        categories={categories}
        initial={{
          name: product.name,
          slug: product.slug,
          description: product.description,
          price: (product.price / 100).toFixed(2),
          oldPrice: product.oldPrice != null ? (product.oldPrice / 100).toFixed(2) : '',
          categoryId: product.categoryId,
          imagePath: product.imagePath,
          isAvailable: product.isAvailable,
          isFeatured: product.isFeatured,
        }}
      />
    </div>
  )
}
