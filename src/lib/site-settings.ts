/**
 * Runtime site settings — merges the DB row (id = 1) over the static
 * site-config defaults. Every server component / route handler that needs
 * an editable setting should import getSiteSettings() from here rather than
 * reading siteConfig directly.
 *
 * Server-only. Uses Next.js unstable_cache so the DB is hit at most once per
 * revalidation cycle, not on every request. Falls back to the static defaults
 * when the database is unreachable (e.g. during `next build` on a machine
 * without a DATABASE_URL) so builds never fail on a settings lookup.
 */
import 'server-only'
import { unstable_cache } from 'next/cache'
import { prisma } from './prisma'
import { siteConfig } from './site-config'

export interface SiteSettingsData {
  name: string
  phone: string
  /** Raw number used for wa.me links — international format without +, e.g. 201026768854 */
  whatsapp: string
  /** Display-friendly number shown to visitors, e.g. 01026768854 */
  whatsappDisplay: string
  address: string
  workingHours: string
}

function staticDefaults(): SiteSettingsData {
  return {
    name:            siteConfig.name,
    phone:           siteConfig.phone,
    whatsapp:        siteConfig.whatsapp,
    whatsappDisplay: siteConfig.whatsappDisplay,
    address:         siteConfig.address,
    workingHours:    siteConfig.workingHours,
  }
}

const fetchSettings = unstable_cache(
  async (): Promise<SiteSettingsData> => {
    try {
      const row = await prisma.siteSettings.findUnique({ where: { id: 1 } })

      return {
        name:            row?.name            || siteConfig.name,
        phone:           row?.phone           || siteConfig.phone,
        whatsapp:        row?.whatsapp        || siteConfig.whatsapp,
        whatsappDisplay: row?.whatsappDisplay || siteConfig.whatsappDisplay,
        address:         row?.address         || siteConfig.address,
        workingHours:    row?.workingHours    || siteConfig.workingHours,
      }
    } catch {
      // DB unreachable (no DATABASE_URL / network) — build-safe fallback
      return staticDefaults()
    }
  },
  ['site-settings'],
  { tags: ['site-settings'], revalidate: false },
)

export async function getSiteSettings(): Promise<SiteSettingsData> {
  return fetchSettings()
}
