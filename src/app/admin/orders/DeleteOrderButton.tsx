'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { strings } from '@/lib/strings'

interface Props {
  orderId: number
  publicCode: string
  redirectTo?: string
  compact?: boolean
}

export default function DeleteOrderButton({ orderId, publicCode, redirectTo, compact }: Props) {
  const router = useRouter()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  function open() {
    setError('')
    setConfirmOpen(true)
  }

  async function doDelete() {
    setDeleting(true)
    setError('')
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, { method: 'DELETE' })
      if (res.ok) {
        setConfirmOpen(false)
        if (redirectTo) {
          router.replace(redirectTo)
        }
        router.refresh()
        return
      }
      let data: { error?: string } = {}
      try {
        data = (await res.json()) as { error?: string }
      } catch {
        /* non-JSON body */
      }
      setError(data.error ?? strings.adminErrServer)
    } catch {
      setError(strings.adminErrServer)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={`bg-red-50 hover:bg-red-100 text-red-600 font-medium rounded-lg transition-colors ${
          compact ? 'text-xs px-2 py-1' : 'text-sm px-3 py-2'
        }`}
      >
        {strings.adminOrderDelete}
      </button>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-order-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setConfirmOpen(false)
          }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
            <h2
              id="delete-order-dialog-title"
              className="text-lg font-bold text-gray-800"
            >
              {strings.adminOrderDeleteConfirmTitle}
            </h2>

            {error ? (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            ) : (
              <p className="text-sm text-gray-600">
                {strings.adminOrderDeleteConfirm(publicCode)}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={deleting}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
              >
                {error ? strings.adminClose : strings.adminCancel}
              </button>
              {!error && (
                <button
                  type="button"
                  onClick={doDelete}
                  disabled={deleting}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
                >
                  {deleting ? strings.adminOrderDeleting : strings.adminOrderDeleteConfirmBtn}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
