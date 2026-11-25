'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { siteConfig } from '@/lib/site-config'
import { useCart } from '@/context/CartContext'

export default function Header() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const { itemCount } = useCart()

  function isActive(href: string) {
    if (href === '/') return pathname === '/'
    return pathname.startsWith(href)
  }

  return (
    <header className="bg-white shadow-sm border-b border-brand-100 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
              <Link href="/" className="flex items-center gap-2 text-2xl font-black text-brand-600 tracking-tight">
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
          {siteConfig.name}
        </Link>
        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6">
          {siteConfig.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={[
                'font-medium transition-colors text-sm',
                isActive(item.href)
                  ? 'text-brand-600 border-b-2 border-brand-600 pb-0.5'
                  : 'text-gray-600 hover:text-brand-600',
              ].join(' ')}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Cart icon */}
        <div className="flex items-center gap-3">
          <Link
            href="/cart"
            aria-label={`عربة التسوق${itemCount > 0 ? ` (${itemCount} منتج)` : ''}`}
            className="relative p-2 rounded-full hover:bg-brand-50 transition-colors"
          >
            <svg
              className="w-6 h-6 text-brand-600"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.874-7.148a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
              />
            </svg>
            {itemCount > 0 && (
              <span className="absolute -top-0.5 -left-0.5 min-w-[1rem] h-4 bg-accent-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none px-0.5">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </Link>

          {/* Mobile hamburger */}
          <button
            aria-label="القائمة"
            className="md:hidden p-2 rounded-full hover:bg-brand-50 transition-colors"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg
              className="w-6 h-6 text-gray-600"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile nav dropdown */}
      {menuOpen && (
        <nav className="md:hidden border-t border-brand-100 bg-white">
          {siteConfig.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={[
                'block px-6 py-3 font-medium transition-colors',
                isActive(item.href)
                  ? 'bg-brand-50 text-brand-600'
                  : 'text-gray-700 hover:bg-brand-50 hover:text-brand-600',
              ].join(' ')}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/cart"
            className={[
              'block px-6 py-3 font-medium transition-colors',
              pathname === '/cart'
                ? 'bg-brand-50 text-brand-600'
                : 'text-gray-700 hover:bg-brand-50 hover:text-brand-600',
            ].join(' ')}
            onClick={() => setMenuOpen(false)}
          >
            السلة {itemCount > 0 && `(${itemCount})`}
          </Link>
        </nav>
      )}
    </header>
  )
}
