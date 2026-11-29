'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { strings } from '@/lib/strings'

interface Props {
  period: 'today-sales' | 'month-sales'
  count: number
  totalFormatted: string
}

export default function BulkDeleteButton({ period, count, totalFormatted }: Props) {
  const router = useRouter()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  function open() {
    setError('')
    setTyped('')
    setConfirmOpen(true)
  }

  async function doDelete() {
    if (typed !== strings.adminBulkDeleteWord) return
    setDeleting(true)
    setError('')
    try {
      const res = await fetch('/api/admin/orders/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ period }),
      })
      if (res.ok) {
        setConfirmOpen(false)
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

  const canConfirm = typed === strings.adminBulkDeleteWord

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="bg-red-50 hover:bg-red-100 text-red-600 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
      >
        {strings.adminBulkDeleteBtn}
      </button>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-delete-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setConfirmOpen(false)
          }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
            <h2
              id="bulk-delete-dialog-title"
              className="text-lg font-bold text-gray-800"
            >
              {strings.adminBulkDeleteTitle}
            </h2>

            {error ? (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            ) : (
              <>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {strings.adminBulkDeleteWarn(count, totalFormatted)}
                </p>
                <div>
                  <label
                    htmlFor="bulk-delete-confirm-input"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    {strings.adminBulkDeleteTypeHint}
                  </label>
                  <input
                    id="bulk-delete-confirm-input"
                    type="text"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    disabled={deleting}
                    autoComplete="off"
                    dir="rtl"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-400 disabled:opacity-50"
                  />
                </div>
              </>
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
                  disabled={deleting || !canConfirm}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deleting ? strings.adminOrderDeleting : strings.adminBulkDeleteConfirmBtn}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
