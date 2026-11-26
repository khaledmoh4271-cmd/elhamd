'use client'
import { useState, useEffect, useRef, type FormEvent, type ChangeEvent } from 'react'
import { useRouter } from 'next/navigation'
import { strings } from '@/lib/strings'
import { getImageUrl } from '@/lib/image'

export interface ProductFormInitial {
  name: string
  slug: string
  description: string
  /** Price already converted to an EGP string, e.g. "25.50". */
  price: string
  /** Old price (before discount) as an EGP string, e.g. "30.00". Empty when not set. */
  oldPrice: string
  /** '' when no category is selected. */
  categoryId: number | ''
  /** Stored image path ('' when none). */
  imagePath: string
  isAvailable: boolean
  isFeatured: boolean
}

interface ProductFormProps {
  mode: 'create' | 'edit'
  productId?: number
  initial: ProductFormInitial
  categories: Array<{ id: number; name: string }>
}

export default function ProductForm({
  mode,
  productId,
  initial,
  categories,
}: ProductFormProps) {
  const router = useRouter()
  const [name, setName] = useState(initial.name)
  const [slug, setSlug] = useState(initial.slug)
  const [description, setDescription] = useState(initial.description)
  const [price, setPrice] = useState(initial.price)
  const [oldPrice, setOldPrice] = useState(initial.oldPrice)
  const [categoryId, setCategoryId] = useState<string>(
    initial.categoryId === '' ? '' : String(initial.categoryId),
  )
  const [isAvailable, setIsAvailable] = useState(initial.isAvailable)
  const [isFeatured, setIsFeatured] = useState(initial.isFeatured)

  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')
  const [loading, setLoading] = useState(false)

  // Build a local object URL for a newly-selected file and revoke it on change.
  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(imageFile)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [imageFile])

  const existingImageUrl =
    initial.imagePath && !removeImage ? getImageUrl(initial.imagePath) : undefined
  const previewSrc = previewUrl ?? existingImageUrl
  const hasExistingImage = Boolean(initial.imagePath)

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setImageFile(file)
    if (file) setRemoveImage(false) // a new file overrides any pending removal
  }

  function clearFile() {
    setImageFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrors({})
    setGeneralError('')
    setLoading(true)

    const fd = new FormData()
    fd.set('name', name)
    fd.set('slug', slug)
    fd.set('description', description)
    fd.set('price', price)
    fd.set('oldPrice', oldPrice)
    fd.set('categoryId', categoryId)
    fd.set('isAvailable', String(isAvailable))
    fd.set('isFeatured', String(isFeatured))
    if (imageFile) fd.set('image', imageFile)
    if (removeImage && !imageFile) fd.set('removeImage', 'true')

    const url =
      mode === 'create' ? '/api/admin/products' : `/api/admin/products/${productId}`
    const method = mode === 'create' ? 'POST' : 'PUT'

    try {
      const res = await fetch(url, { method, body: fd })

      if (res.ok) {
        router.replace('/admin/products')
        router.refresh()
        return
      }

      let data: { errors?: Record<string, string>; error?: string } = {}
      try {
        data = (await res.json()) as { errors?: Record<string, string>; error?: string }
      } catch {
        /* non-JSON error body */
      }

      if (res.status === 400 && data.errors) {
        setErrors(data.errors)
      } else if (res.status === 401) {
        setGeneralError(strings.adminErrUnauthorized)
      } else if (res.status === 403) {
        setGeneralError(strings.adminErrForbidden)
      } else {
        setGeneralError(data.error ?? strings.adminErrServer)
      }
    } catch {
      setGeneralError(strings.adminErrServer)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 bg-white rounded-xl shadow-sm p-5">
      {/* Name */}
      <div>
        <label htmlFor="pf-name" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminFieldName}
        </label>
        <input
          id="pf-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          placeholder={strings.adminFieldNamePlaceholder}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
      </div>

      {/* Slug */}
      <div>
        <label htmlFor="pf-slug" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminFieldSlug}
        </label>
        <input
          id="pf-slug"
          type="text"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          dir="ltr"
          maxLength={80}
          placeholder=""
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-left"
        />
        <p className="text-xs text-gray-500 mt-1">{strings.adminFieldSlugHint}</p>
        {errors.slug && <p className="text-xs text-red-600 mt-1">{errors.slug}</p>}
      </div>

      {/* Description */}
      <div>
        <label htmlFor="pf-desc" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminFieldDescription}
        </label>
        <textarea
          id="pf-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          rows={4}
          placeholder={strings.adminFieldDescriptionPlaceholder}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        {errors.description && <p className="text-xs text-red-600 mt-1">{errors.description}</p>}
      </div>

      {/* Price + Category (two columns on larger screens) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pf-price" className="block text-sm font-medium text-gray-700 mb-1">
            {strings.adminFieldPrice}
          </label>
          <input
            id="pf-price"
            type="text"
            inputMode="decimal"
            dir="ltr"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder={strings.adminFieldPricePlaceholder}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-left"
          />
          <p className="text-xs text-gray-500 mt-1">{strings.adminFieldPriceHint}</p>
          {errors.price && <p className="text-xs text-red-600 mt-1">{errors.price}</p>}
        </div>

        <div>
          <label htmlFor="pf-cat" className="block text-sm font-medium text-gray-700 mb-1">
            {strings.adminFieldCategory}
          </label>
          <select
            id="pf-cat"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="">{strings.adminFieldCategoryPlaceholder}</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.categoryId && <p className="text-xs text-red-600 mt-1">{errors.categoryId}</p>}
        </div>
      </div>

      {/* Old price (discount) */}
      <div>
        <label htmlFor="pf-old-price" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminFieldOldPrice}
        </label>
        <input
          id="pf-old-price"
          type="text"
          inputMode="decimal"
          dir="ltr"
          value={oldPrice}
          onChange={(e) => setOldPrice(e.target.value)}
          placeholder={strings.adminFieldOldPricePlaceholder}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-left"
        />
        <p className="text-xs text-gray-500 mt-1">{strings.adminFieldOldPriceHint}</p>
        {errors.oldPrice && <p className="text-xs text-red-600 mt-1">{errors.oldPrice}</p>}
      </div>

      {/* Image */}
      <div>
        <span className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminFieldImage}
        </span>
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Preview */}
          <div className="w-28 h-28 shrink-0 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 flex items-center justify-center">
            {previewSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewSrc}
                alt={strings.adminImagePreview}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-gray-400 text-xs text-center px-2">{strings.adminNoImage}</span>
            )}
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-2 flex-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onFileChange}
              className="text-sm text-gray-600 file:ml-0 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-brand-700 file:font-medium hover:file:bg-brand-100"
            />
            <p className="text-xs text-gray-500">{strings.adminFieldImageHint}</p>
            {errors.image && <p className="text-xs text-red-600">{errors.image}</p>}

            {imageFile ? (
              <button
                type="button"
                onClick={clearFile}
                className="self-start text-xs text-gray-500 hover:text-gray-700 underline"
              >
                {strings.adminImageChange}
              </button>
            ) : hasExistingImage ? (
              removeImage ? (
                <button
                  type="button"
                  onClick={() => setRemoveImage(false)}
                  className="self-start text-xs text-brand-600 hover:underline"
                >
                  {strings.adminImageRestore}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setRemoveImage(true)}
                  className="self-start text-xs text-red-600 hover:underline"
                >
                  {strings.adminImageRemove}
                </button>
              )
            ) : null}
          </div>
        </div>
      </div>

      {/* Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => setIsAvailable(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
          />
          <span className="text-sm text-gray-700">{strings.adminFieldIsAvailable}</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isFeatured}
            onChange={(e) => setIsFeatured(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
          />
          <span className="text-sm text-gray-700">{strings.adminFieldIsFeatured}</span>
        </label>
      </div>

      {/* General error */}
      {generalError && (
        <p role="alert" className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
          {generalError}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={loading}
          className="bg-brand-600 hover:bg-brand-700 text-white rounded-lg px-5 py-2.5 font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? strings.adminSaving : strings.adminSave}
        </button>
        <button
          type="button"
          onClick={() => router.push('/admin/products')}
          className="text-gray-600 hover:text-gray-800 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
        >
          {strings.adminCancel}
        </button>
      </div>
    </form>
  )
}
