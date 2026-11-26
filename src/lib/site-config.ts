export const siteConfig = {
  name: 'منظفات الحمد',
  tagline:'نظافــة تبدأ باختيارك الصحيح 🌟',
  phone: '01026768854',
  whatsapp: process.env.WHATSAPP_NUMBER ?? '201026768854',
  whatsappDisplay: '01026768854',
  address: 'عزبة الشال، شارع الفرن، أمام مسجد الهنداوي، المنصورة',
  mapUrl: 'https://www.google.com/maps?q=31.0414,31.3987',
  workingHours: 'السبت – الخميس: 9 ص – 12 م',
  nav: [
    { label: 'الرئيسية', href: '/' },
    { label: 'المنتجات', href: '/products' },
    { label: 'تواصل معنا', href: '/contact' },
  ],
} as const
