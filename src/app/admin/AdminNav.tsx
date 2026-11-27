'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { strings } from '@/lib/strings'
import { siteConfig } from '@/lib/site-config'

const NAV_ITEMS = [
  { href: '/admin',          label: 'الرئيسية' },
  { href: '/admin/products', label: strings.adminNavProducts },
  { href: '/admin/orders',   label: strings.adminNavOrders },
  { href: '/admin/site',     label: strings.adminNavSite },
  { href: '/admin/account',  label: strings.adminNavAccount },
]

export default function AdminNav() {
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

  return (
    <nav className="bg-white border-b border-brand-100 shadow-sm sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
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
        <div className="flex items-center gap-1 overflow-x-auto">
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
                {label}
              </Link>
            )
          })}
          <button
            onClick={handleLogout}
            className="mr-2 px-3 py-1.5 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 whitespace-nowrap transition-colors"
          >
            {strings.adminNavLogout}
          </button>
        </div>
      </div>
    </nav>
  )
}