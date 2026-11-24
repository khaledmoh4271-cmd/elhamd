'use client'

import { useRouter } from 'next/navigation'
import { ALLOWED_SORTS } from '@/lib/constants'
import { strings } from '@/lib/strings'

interface SortSelectProps {
  current: string
  q?: string
  categorySlug?: string
}

export default function SortSelect({ current, q, categorySlug }: SortSelectProps) {
  const router = useRouter()

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (categorySlug) params.set('category', categorySlug)
    if (e.target.value && e.target.value !== 'newest') params.set('sort', e.target.value)
    const qs = params.toString()
    router.push(`/products${qs ? `?${qs}` : ''}`)
  }

  return (
    <select
      id="sort-select"
      value={current}
      onChange={handleChange}
      className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-400"
    >
      {ALLOWED_SORTS.map((s) => (
        <option key={s} value={s}>
          {strings.sortOptions[s]}
        </option>
      ))}
    </select>
  )
}
