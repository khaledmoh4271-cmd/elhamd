import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'لوحة التحكم', robots: { index: false, follow: false } }

const STATUS_LABELS: Record<string, string> = {
  NEW: 'جديد',
  CONFIRMED: 'مؤكد',
  DELIVERED: 'تم التوصيل',
  CANCELLED: 'ملغي',
}

const money = (piasters: number) => `${(piasters / 100).toFixed(2)} جنيه`

export default async function AdminRootPage() {
  await requireAdmin()

  const [newOrders, totalOrders, totalProducts, recentOrders, recentProducts] =
    await Promise.all([
      prisma.order.count({ where: { status: 'NEW' } }),
      prisma.order.count(),
      prisma.product.count(),
      prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
      prisma.product.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { category: true },
      }),
    ])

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

      {/* آخر الطلبات */}
      <section className="bg-white rounded-xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black">آخر الطلبات</h2>
          <Link href="/admin/orders" className="text-sm text-blue-600">
            عرض الكل
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="text-gray-500 text-sm">لا توجد طلبات</p>
        ) : (
          <ul className="divide-y">
            {recentOrders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="flex items-center justify-between py-3 hover:bg-gray-50 px-2 rounded"
                >
                  <span className="font-medium">{o.customerName}</span>
                  <span className="text-sm text-gray-500">
                    {STATUS_LABELS[o.status] ?? o.status}
                  </span>
                  <span className="font-bold">{money(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* آخر المنتجات */}
      <section className="bg-white rounded-xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black">آخر المنتجات</h2>
          <div className="flex gap-3">
            <Link
              href="/admin/products/new"
              className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-md"
            >
              إضافة منتج
            </Link>
            <Link href="/admin/products" className="text-sm text-blue-600 py-1.5">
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
              <span className="font-bold">{money(p.price)}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* الموقع */}
      <section className="bg-white rounded-xl shadow-sm p-5 flex items-center justify-between">
        <h2 className="text-lg font-black">بيانات الموقع</h2>
        <Link href="/admin/site" className="text-sm text-blue-600">
          فتح
        </Link>
      </section>
    </div>
  )
}