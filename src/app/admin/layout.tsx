import type { Metadata } from 'next'
import AdminNav from './AdminNav'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // The document <html>/<body>, font, dir="rtl" and CartProvider come from the
  // root layout. This layout only adds the admin chrome — no nested document
  // tags, so the public Header/Footer never wrap admin pages.
  return (
    <div className="min-h-screen bg-gray-100">
      <AdminNav />
      <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
    </div>
  )
}
