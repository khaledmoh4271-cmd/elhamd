import Link from 'next/link'
import HeaderServer from '@/components/HeaderServer'
import Footer from '@/components/Footer'
import { strings } from '@/lib/strings'

export default function NotFound() {
  return (
    <div className="flex flex-col min-h-screen">
      <HeaderServer />
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-20 text-center">
        <p className="text-2xl font-bold text-gray-700 mb-3">{strings.notFound}</p>
        <Link href="/" className="text-brand-600 hover:underline font-medium">
          {strings.backHome}
        </Link>
      </main>
      <Footer />
    </div>
  )
}
