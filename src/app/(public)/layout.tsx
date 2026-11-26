import HeaderServer from '@/components/HeaderServer'
import Footer from '@/components/Footer'

/**
 * Public chrome: Header + Footer wrap only the public storefront routes.
 * Lives in a route group so it does NOT cover /admin (which uses its own
 * AdminNav layout). The document <html>/<body> and CartProvider are provided
 * by the root layout.
 */
export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="flex flex-col min-h-screen">
      <HeaderServer />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
