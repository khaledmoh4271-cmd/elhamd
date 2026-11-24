import type { Metadata } from 'next'
import { Cairo } from 'next/font/google'
import './globals.css'
import { siteConfig } from '@/lib/site-config'
import { CartProvider } from '@/context/CartContext'

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  variable: '--font-cairo',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} - منتجات تنظيف`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.tagline,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="font-cairo antialiased bg-gray-50 text-gray-900 min-h-screen">
        {/* CartProvider stays at the root so both the public chrome and any
            client cart usage work; admin pages ignore it. The public
            Header/Footer live in (public)/layout.tsx so they never wrap the
            admin area (which has its own AdminNav layout). */}
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  )
}
