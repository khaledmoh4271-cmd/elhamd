/**
 * Thin async server wrapper around the Header client component.
 * Fetches the editable site name from the DB (via getSiteSettings) and
 * passes it in as a prop alongside the static tagline, so Header doesn't
 * need a direct DB import.
 */
import { getSiteSettings } from '@/lib/site-settings'
import { siteConfig } from '@/lib/site-config'
import Header from './Header'

export default async function HeaderServer() {
  const { name } = await getSiteSettings()
  return <Header siteName={name} tagline={siteConfig.tagline} />
}
