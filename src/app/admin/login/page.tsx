import type { Metadata } from 'next'
import Link from 'next/link'
import { getConfigStatus } from '@/lib/auth'
import { strings } from '@/lib/strings'
import LoginForm from './LoginForm'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: strings.adminLoginTitle,
  robots: { index: false, follow: false },
}

export default async function AdminLoginPage() {
  const status = await getConfigStatus()

  if (status !== 'ok') {
    const msg =
      status === 'weak-secret'
        ? strings.adminSetupWeakSecret
        : strings.adminSetupWeakPassword

    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50 p-4">
        <div className="bg-white rounded-xl shadow-md max-w-md w-full p-8 text-center space-y-4">
          <div className="text-5xl">⚠️</div>
          <h1 className="text-xl font-bold text-red-700">{strings.adminSetupErrorTitle}</h1>
          <p className="text-sm text-red-600 leading-relaxed">{msg}</p>
          <Link href="/" className="block text-center bg-accent-500 hover:bg-accent-600 text-white font-bold rounded-lg py-3 text-sm transition-colors">
            ← {strings.adminBackToSite}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white rounded-xl shadow-md max-w-sm w-full p-8 space-y-6">
        <div className="text-center">
          <div className="text-4xl mb-2">🔐</div>
          <h1 className="text-2xl font-bold text-gray-800">{strings.adminLoginHeading}</h1>
        </div>
        <LoginForm />
        <Link href="/" className="block text-center bg-accent-500 hover:bg-accent-600 text-white font-bold rounded-lg py-3 text-sm transition-colors">
          ← {strings.adminBackToSite}
        </Link>
      </div>
    </div>
  )
}
