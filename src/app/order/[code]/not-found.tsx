import Link from 'next/link'
import { strings } from '@/lib/strings'

export default function OrderNotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center">
      <p className="text-6xl mb-6">📋</p>
      <h1 className="text-3xl font-black text-gray-800 mb-3">{strings.orderNotFound}</h1>
      <p className="text-gray-500 mb-8">{strings.orderNotFoundHint}</p>
      <Link
        href="/"
        className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-bold px-6 py-3 rounded-xl transition-colors"
      >
        {strings.backHome}
      </Link>
    </div>
  )
}
