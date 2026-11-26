import Link from 'next/link'
import { strings } from '@/lib/strings'

export default function NotFound() {
  return (
    <div dir="rtl" className="text-center py-16">
      <p className="text-xl font-bold text-gray-700 mb-3">{strings.adminOrderNotFound}</p>
      <Link href="/admin/orders" className="text-brand-600 hover:underline font-medium">
        {strings.adminOrderBackToOrders}
      </Link>
    </div>
  )
}
