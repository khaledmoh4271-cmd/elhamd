'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { strings } from '@/lib/strings'

const NAV_ITEMS = [
  { href: '/admin/products', label: strings.adminNavProducts },
  { href: '/admin/orders',   label: strings.adminNavOrders },
  { href: '/admin/site',     label: strings.adminNavSite },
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
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <span className="font-bold text-blue-700 shrink-0">الحمد — إدارة</span>
        <div className="flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                pathname.startsWith(href)
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {label}
            </Link>
          ))}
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
