'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { siteConfig } from '@/lib/site-config'
import { strings } from '@/lib/strings'
import { useCart } from '@/context/CartContext'

interface HeaderProps {
  /** Store name — fetched from the DB by the server wrapper (HeaderServer). */
  siteName: string
  /** Static tagline shown under the site name. */
  tagline: string
  /** Count of active offer products (available + has oldPrice > price). */
  offersCount: number
}

export default function Header({ siteName, tagline, offersCount }: HeaderProps) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const { itemCount } = useCart()

  function isActive(href: string) {
    if (href === '/') return pathname === '/'
    return pathname.startsWith(href)
  }

  const offersActive = offersCount > 0
  const offersLinkActive = isActive('/offers')

  /**
   * Weekly-offers nav item. Rendered separately from siteConfig.nav because
   * its look depends on live data (the active offers count). When offers
   * exist it links to /offers with a warm accent color and a subtle glow;
   * when there are none it renders a disabled, struck-through placeholder.
   */
  function renderOffersLink(baseClass: string, onClick?: () => void) {
    if (offersActive) {
      return (
        <Link
          href="/offers"
          onClick={onClick}
          className={[
            baseClass,
            'text-accent-600 font-bold offers-glow',
            offersLinkActive ? 'border-b-2 border-accent-600 pb-0.5' : '',
          ].join(' ')}
        >
          🔥 {strings.offersNavLabel}
        </Link>
      )
    }
    return (
      <span
        aria-disabled="true"
        title={strings.offersNavDisabledTitle}
        onClick={onClick}
        className={[baseClass, 'text-gray-300 line-through cursor-not-allowed'].join(' ')}
      >
        {strings.offersNavLabel}
      </span>
    )
  }

  return (
    <header className="bg-white shadow-sm border-b border-brand-100 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo (right in RTL) + name and tagline stacked — all one link */}
        <Link
          href="/"
          className="flex items-center gap-2 min-w-0 shrink"
        >
          <Image
            src="/logo.png"
            alt={strings.logoAlt}
            width={62}
            height={44}
            priority
            className="shrink-0 w-auto h-11"
          />
          <span className="flex flex-col justify-center min-w-0">
            <span className="flex items-center gap-1">
              <span className="text-lg sm:text-xl font-black text-brand-600 leading-tight">
                {siteName}
              </span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="#1D6FB0"
                width={18}
                height={18}
                aria-label={strings.verifiedStore}
                role="img"
                className="shrink-0"
              >
                <title>{strings.verifiedStore}</title>
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                  clipRule="evenodd"
                />
              </svg>
            </span>
            <span className="hidden sm:block text-xs text-brand-400 leading-tight truncate max-w-[16rem]">
              {tagline}
            </span>
          </span>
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
          <Link
            href="/admin"
            className={[
              'font-medium transition-colors text-sm',
              isActive('/admin')
                ? 'text-brand-600 border-b-2 border-brand-600 pb-0.5'
                : 'text-gray-600 hover:text-brand-600',
            ].join(' ')}
          >
            {strings.adminNav}
          </Link>
          {renderOffersLink('font-medium transition-colors text-sm')}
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
            href="/admin"
            className={[
              'block px-6 py-3 font-medium transition-colors',
              isActive('/admin')
                ? 'bg-brand-50 text-brand-600'
                : 'text-gray-700 hover:bg-brand-50 hover:text-brand-600',
            ].join(' ')}
            onClick={() => setMenuOpen(false)}
          >
            {strings.adminNav}
          </Link>
          {renderOffersLink(
            'block px-6 py-3 font-medium transition-colors',
            () => setMenuOpen(false),
          )}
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
