import { requireAdmin } from '@/lib/auth'
import { getSiteSettings } from '@/lib/site-settings'
import { strings } from '@/lib/strings'
import SiteSettingsForm from './SiteSettingsForm'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: strings.adminSiteTitle,
  robots: { index: false, follow: false },
}

export default async function AdminSitePage() {
  await requireAdmin()
  const settings = await getSiteSettings()

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-black">{strings.adminSiteTitle}</h1>
        <p className="text-sm text-gray-500 mt-1">{strings.adminSiteSubtitle}</p>
      </div>

      <SiteSettingsForm initial={settings} />
    </div>
  )
}
