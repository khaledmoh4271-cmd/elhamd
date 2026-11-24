import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth'
import { strings } from '@/lib/strings'

export const metadata: Metadata = {
  title: strings.adminNavOrders,
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminOrdersPage() {
  await requireAdmin()
  return (
    <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">
      <p className="text-xl font-medium">{strings.adminNavOrders}</p>
      <p className="mt-2 text-sm">{strings.adminComingSoon}</p>
    </div>
  )
}
