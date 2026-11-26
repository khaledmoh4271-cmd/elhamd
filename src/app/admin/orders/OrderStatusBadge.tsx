import { OrderStatus } from '@prisma/client'
import { strings } from '@/lib/strings'

const STATUS_BADGE: Record<OrderStatus, string> = {
  NEW: 'bg-brand-100 text-brand-700',
  CONFIRMED: 'bg-green-100 text-green-700',
  DELIVERED: 'bg-teal-100 text-teal-700',
  CANCELLED: 'bg-red-100 text-red-600',
}

export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`text-xs rounded-full px-2 py-0.5 font-medium ${STATUS_BADGE[status]}`}>
      {strings.adminOrderStatusLabels[status]}
    </span>
  )
}
