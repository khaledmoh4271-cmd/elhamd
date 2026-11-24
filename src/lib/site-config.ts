export const siteConfig = {
  name: 'الحمد',
  tagline: 'منتجات تنظيف بجودة تثق بيها',
  phone: '01096481979',
  whatsapp: process.env.WHATSAPP_NUMBER ?? '201096481979',
  whatsappDisplay: '01096481979',
  address: 'شارع الجمهورية، القاهرة',
  workingHours: 'السبت – الخميس: ٩ ص – ١٠ م',
  nav: [
    { label: 'الرئيسية', href: '/' },
    { label: 'المنتجات', href: '/products' },
    { label: 'تواصل معنا', href: '/contact' },
  ],
} as const
