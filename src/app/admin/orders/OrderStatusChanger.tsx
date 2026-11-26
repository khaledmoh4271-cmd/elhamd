'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ORDER_STATUSES, type OrderStatusValue } from '@/lib/constants'
import { strings } from '@/lib/strings'

interface Props {
  orderId: number
  currentStatus: OrderStatusValue
}

export default function OrderStatusChanger({ orderId, currentStatus }: Props) {
  const router = useRouter()
  const [status, setStatus] = useState<OrderStatusValue>(currentStatus)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    if (status === currentStatus) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (res.ok) {
        router.refresh()
      } else {
        let data: { error?: string } = {}
        try {
          data = (await res.json()) as { error?: string }
        } catch {
          /* non-JSON body */
        }
        setError(data.error ?? strings.adminErrServer)
      }
    } catch {
      setError(strings.adminErrServer)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-2">
      <label
        htmlFor="order-status-select"
        className="block text-sm font-medium text-gray-700"
      >
        {strings.adminOrderChangeStatus}
      </label>
      <div className="flex gap-2">
        <select
          id="order-status-select"
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatusValue)}
          disabled={loading}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {strings.adminOrderStatusLabels[s]}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={save}
          disabled={loading || status === currentStatus}
          className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? strings.adminOrderStatusSaving : strings.adminOrderSaveStatus}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
