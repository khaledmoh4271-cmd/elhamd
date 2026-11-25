import { requireAdmin } from '@/lib/auth'
import { siteConfig } from '@/lib/site-config'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'الموقع', robots: { index: false, follow: false } }

export default async function AdminSitePage() {
  await requireAdmin()

  const rows: { label: string; value: string; ltr?: boolean }[] = [
    { label: 'اسم المتجر', value: siteConfig.name },
    { label: 'الشعار', value: siteConfig.tagline },
    { label: 'رقم التليفون', value: siteConfig.phone, ltr: true },
    { label: 'رقم الواتساب', value: siteConfig.whatsappDisplay, ltr: true },
    { label: 'العنوان', value: siteConfig.address },
    { label: 'مواعيد العمل', value: siteConfig.workingHours },
  ]

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <h1 className="text-2xl font-black">بيانات الموقع</h1>

      <section className="bg-white rounded-xl shadow-sm p-5">
        <dl className="divide-y">
          {rows.map((r) => (
            <div
              key={r.label}
              className="flex items-center justify-between gap-4 py-3"
            >
              <dt className="text-sm text-gray-500 shrink-0">{r.label}</dt>
              <dd
                className="font-medium text-end"
                dir={r.ltr ? 'ltr' : undefined}
              >
                {r.value}
              </dd>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-sm text-gray-500 shrink-0">الخريطة</dt>
            <dd>
              <a
                href={siteConfig.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-600"
              >
                فتح الخريطة
              </a>
            </dd>
          </div>
        </dl>
      </section>

      <section className="bg-brand-50 rounded-xl p-5 text-sm text-gray-700">
        لتعديل هذه البيانات، عدّل الملف <span dir="ltr">src/lib/site-config.ts</span>{' '}
        ثم احفظ، وستتغير في الفوتر وصفحة التواصل تلقائياً.
      </section>
    </div>
  )
}