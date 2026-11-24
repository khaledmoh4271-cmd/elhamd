import Link from 'next/link'
import { strings } from '@/lib/strings'

export default function ProductNotFound() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-24 text-center">
      <p className="text-6xl mb-6">📦</p>
      <h1 className="text-3xl font-black text-gray-800 mb-3">{strings.productNotFoundTitle}</h1>
      <p className="text-gray-500 mb-8">{strings.productNotFoundHint}</p>
      <Link
        href="/products"
        className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-bold px-6 py-3 rounded-xl transition-colors"
      >
        {strings.backToProducts}
      </Link>
    </div>
  )
}
