import { requireAdmin } from '@/lib/auth'
import { strings } from '@/lib/strings'
import ChangePasswordForm from './ChangePasswordForm'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: strings.adminAccountTitle,
  robots: { index: false, follow: false },
}

export default async function AdminAccountPage() {
  await requireAdmin()

  return (
    <div className="max-w-md mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-black">{strings.adminAccountTitle}</h1>
        <p className="text-sm text-gray-500 mt-1">{strings.adminAccountSubtitle}</p>
      </div>
      <ChangePasswordForm />
    </div>
  )
}
