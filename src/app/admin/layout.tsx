import type { Metadata } from 'next'
import { isAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import AdminNav from './AdminNav'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const loggedIn = await isAdmin()
  const newOrdersCount = loggedIn
    ? await prisma.order.count({ where: { status: 'NEW' } })
    : 0

  // The document <html>/<body>, font, dir="rtl" and CartProvider come from the
  // root layout. This layout only adds the admin chrome — no nested document
  // tags, so the public Header/Footer never wrap admin pages.
  return (
    <div className="min-h-screen bg-gray-100">
      <AdminNav newOrdersCount={newOrdersCount} />
      <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
    </div>
  )
}
