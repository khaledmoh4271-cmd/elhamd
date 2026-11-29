/**
 * Thin async server wrapper around the Header client component.
 * Fetches the editable site name from the DB (via getSiteSettings) and
 * the count of active offers, then passes them as props to Header.
 *
 * Both the count here and the /offers page use countOfferProducts /
 * getOfferProducts from src/lib/queries.ts, which share the same
 * isOfferRow predicate (isAvailable && oldPrice != null && oldPrice > price).
 * This guarantees the header state and the page content can never disagree.
 */
import { getSiteSettings } from '@/lib/site-settings'
import { siteConfig } from '@/lib/site-config'
import { countOfferProducts } from '@/lib/queries'
import Header from './Header'

export default async function HeaderServer() {
  const [{ name }, offersCount] = await Promise.all([
    getSiteSettings(),
    countOfferProducts(),
  ])

  return (
    <Header
      siteName={name}
      tagline={siteConfig.tagline}
      offersCount={offersCount}
    />
  )
}
