import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { strings } from '@/lib/strings'
import ProductForm from '../ProductForm'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: strings.adminNewProductTitle,
  robots: { index: false, follow: false },
}

export default async function NewProductPage() {
  await requireAdmin()

  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: 'asc' },
    select: { id: true, name: true },
  })

  return (
    <div dir="rtl" className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-800">{strings.adminNewProductTitle}</h1>
      <ProductForm
        mode="create"
        categories={categories}
        initial={{
          name: '',
          slug: '',
          description: '',
          price: '',
          oldPrice: '',
          categoryId: '',
          imagePath: '',
          isAvailable: true,
          isFeatured: false,
        }}
      />
    </div>
  )
}
