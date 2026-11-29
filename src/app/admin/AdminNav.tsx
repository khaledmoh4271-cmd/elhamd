'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { strings } from '@/lib/strings'
import { siteConfig } from '@/lib/site-config'

const NAV_ITEMS = [
  { href: '/admin',          label: 'الرئيسية' },
  { href: '/admin/products', label: strings.adminNavProducts },
  { href: '/admin/orders',   label: strings.adminNavOrders },
  { href: '/admin/sales',    label: strings.adminNavSales },
  { href: '/admin/site',     label: strings.adminNavSite },
  { href: '/admin/account',  label: strings.adminNavAccount },
]

interface AdminNavProps {
  /** Count of orders with status NEW — shown as a badge on the orders item. */
  newOrdersCount: number
}

export default function AdminNav({ newOrdersCount }: AdminNavProps) {
  const pathname = usePathname()
  const router = useRouter()

  // Hide nav on the login page itself
  if (pathname === '/admin/login') return null

  async function handleLogout() {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })
    router.replace('/admin/login')
    router.refresh()
  }

  // Shared logo + site name markup
  const logo = (
    <span className="flex items-center gap-2 font-black text-brand-600 shrink-0">
      <span
        role="img"
        aria-label={siteConfig.name}
        className="inline-block h-10 w-7 shrink-0"
        style={{
          backgroundImage: 'url(/logo.png)',
          backgroundSize: '452.6% auto',
          backgroundPosition: '47% 32.5%',
          backgroundRepeat: 'no-repeat',
        }}
      />
      {siteConfig.name} — إدارة
    </span>
  )

  // Shared back-to-site link
  const backLink = (
    <Link
      href="/"
      className="bg-accent-500 hover:bg-accent-600 text-white font-bold rounded-md px-4 py-2 text-sm whitespace-nowrap shadow-sm transition-colors"
    >
      ← {strings.adminBackToSite}
    </Link>
  )

  // Shared tab links + logout
  const tabLinks = (
    <>
      {NAV_ITEMS.map(({ href, label }) => {
        const active =
          href === '/admin' ? pathname === '/admin' : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
              active
                ? 'bg-brand-100 text-brand-700'
                : 'text-gray-600 hover:bg-brand-50'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              {label}
              {href === '/admin/orders' && newOrdersCount > 0 && (
                <span
                  aria-label={
                    newOrdersCount > 99
                      ? 'أكثر من 99 طلب جديد'
                      : `${newOrdersCount} طلب جديد`
                  }
                  className="inline-flex items-center justify-center bg-red-600 text-white text-xs font-bold rounded-full min-w-[1.25rem] h-5 px-1 leading-none"
                >
                  {newOrdersCount > 99 ? '99+' : newOrdersCount}
                </span>
              )}
            </span>
          </Link>
        )
      })}
      <button
        onClick={handleLogout}
        className="mr-2 px-3 py-1.5 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 whitespace-nowrap transition-colors"
      >
        {strings.adminNavLogout}
      </button>
    </>
  )

  return (
    <nav className="bg-white border-b border-brand-100 shadow-sm sticky top-0 z-10">
      {/* ── Mobile layout (below md): two rows ─────────────────────────────── */}
      <div className="md:hidden max-w-5xl mx-auto px-4">
        {/* Row 1: logo | back-to-site */}
        <div className="h-14 flex items-center justify-between gap-2">
          {logo}
          {backLink}
        </div>
        {/* Row 2: tabs + logout, horizontally scrollable */}
        <div className="flex items-center gap-1 overflow-x-auto pb-2">
          {tabLinks}
        </div>
      </div>

      {/* ── Desktop layout (md+): single row, unchanged ─────────────────────── */}
      <div className="hidden md:flex max-w-5xl mx-auto px-4 h-16 items-center justify-between gap-4">
        {logo}
        <div className="flex items-center gap-1 overflow-x-auto">
          {backLink}
          {tabLinks}
        </div>
      </div>
    </nav>
  )
}
