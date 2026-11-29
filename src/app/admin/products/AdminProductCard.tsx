'use client'
import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { strings } from '@/lib/strings'
import { getImageUrl } from '@/lib/image'
import { formatPrice } from '@/lib/utils'

interface Props {
  id: number
  name: string
  slug: string
  price: number
  oldPrice: number | null
  imagePath: string
  categoryName: string
  isAvailable: boolean
  isFeatured: boolean
  /** Number of order items referencing this product (0 means deletable). */
  orderItemCount: number
}

interface ChipProps {
  active: boolean
  loading: boolean
  onClick: () => void
  activeLabel: string
  inactiveLabel: string
  activeClass: string
  inactiveClass: string
  ariaLabel: string
}

function ToggleChip({
  active,
  loading,
  onClick,
  activeLabel,
  inactiveLabel,
  activeClass,
  inactiveClass,
  ariaLabel,
}: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`text-xs rounded-full px-2 py-0.5 font-medium transition-colors disabled:opacity-50 ${
        active ? activeClass : inactiveClass
      }`}
    >
      {loading ? '…' : active ? activeLabel : inactiveLabel}
    </button>
  )
}

export default function AdminProductCard(props: Props) {
  const router = useRouter()
  const imageUrl = getImageUrl(props.imagePath)
  const isOffer = props.oldPrice !== null && props.oldPrice > props.price

  const [busy, setBusy] = useState<'isAvailable' | 'isFeatured' | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  async function toggle(
    field: 'isAvailable' | 'isFeatured',
    next: boolean,
  ): Promise<void> {
    setBusy(field)
    try {
      const res = await fetch(`/api/admin/products/${props.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: next }),
      })
      if (res.ok) {
        router.refresh()
      }
    } catch {
      /* network error — leave state as-is */
    } finally {
      setBusy(null)
    }
  }

  function openDeleteDialog() {
    setDeleteError('')
    setConfirmOpen(true)
  }

  async function doDelete() {
    setDeleting(true)
    setDeleteError('')
    try {
      const res = await fetch(`/api/admin/products/${props.id}`, { method: 'DELETE' })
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
      setDeleteError(data.error ?? strings.adminErrServer)
    } catch {
      setDeleteError(strings.adminErrServer)
    } finally {
      setDeleting(false)
    }
  }

  // When the product has order items, the confirm dialog shows the friendly
  // Arabic error instead of a destructive action.
  const blockedByOrders = props.orderItemCount > 0

  return (
    <article className="bg-white rounded-xl shadow-sm overflow-hidden flex flex-col h-full">
      {/* Thumbnail */}
      <div className="relative h-44 w-full bg-gray-100 flex items-center justify-center">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={props.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <span className="text-gray-300 text-sm">{strings.adminNoImage}</span>
        )}
      </div>

      {/* Details */}
      <div className="p-4 flex flex-col gap-2 flex-1">
        <p className="font-semibold text-gray-800 leading-snug">{props.name}</p>

        {props.categoryName && (
          <p className="text-xs text-gray-500">{props.categoryName}</p>
        )}

        <p className="text-sm font-medium text-gray-700">{formatPrice(props.price)}</p>

        {/* Quick toggle badges */}
        <div className="flex flex-wrap gap-2">
          {isOffer && (
            <span className="text-xs rounded-full px-2 py-0.5 font-bold bg-accent-500 text-white">
              {strings.adminOfferBadge}
            </span>
          )}
          <ToggleChip
            active={props.isAvailable}
            loading={busy === 'isAvailable'}
            onClick={() => toggle('isAvailable', !props.isAvailable)}
            activeLabel={strings.adminAvailable}
            inactiveLabel={strings.adminUnavailable}
            activeClass="bg-green-100 text-green-700"
            inactiveClass="bg-red-100 text-red-600"
            ariaLabel={strings.adminFieldIsAvailable}
          />
          <ToggleChip
            active={props.isFeatured}
            loading={busy === 'isFeatured'}
            onClick={() => toggle('isFeatured', !props.isFeatured)}
            activeLabel={strings.adminFeatured}
            inactiveLabel={strings.adminNotFeatured}
            activeClass="bg-yellow-100 text-yellow-700"
            inactiveClass="bg-gray-100 text-gray-500"
            ariaLabel={strings.adminFieldIsFeatured}
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-auto pt-3">
          <Link
            href={`/admin/products/${props.id}/edit`}
            className="flex-1 text-center bg-brand-50 hover:bg-brand-100 text-brand-700 text-sm font-medium px-3 py-2 rounded-lg transition-colors"
          >
            {strings.adminEdit}
          </Link>
          <button
            type="button"
            onClick={openDeleteDialog}
            className="bg-red-50 hover:bg-red-100 text-red-600 text-sm font-medium px-3 py-2 rounded-lg transition-colors"
          >
            {strings.adminDelete}
          </button>
        </div>
      </div>

      {/* Confirm / error dialog */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setConfirmOpen(false)
          }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
            <h2 id="delete-dialog-title" className="text-lg font-bold text-gray-800">
              {strings.adminDeleteConfirmTitle}
            </h2>

            {deleteError ? (
              <p role="alert" className="text-sm text-red-600">
                {deleteError}
              </p>
            ) : blockedByOrders ? (
              <p className="text-sm text-gray-600">{strings.adminDeleteHasOrders}</p>
            ) : (
              <p className="text-sm text-gray-600">
                {strings.adminDeleteConfirm(props.name)}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={deleting}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
              >
                {deleteError ? strings.adminClose : strings.adminCancel}
              </button>
              {!blockedByOrders && !deleteError && (
                <button
                  type="button"
                  onClick={doDelete}
                  disabled={deleting}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
                >
                  {deleting ? strings.adminDeleting : strings.adminDeleteConfirmBtn}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  )
}
