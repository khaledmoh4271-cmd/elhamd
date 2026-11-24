import { requireAdmin } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function AdminRootPage() {
  await requireAdmin()
  redirect('/admin/products')
}
