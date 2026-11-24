# الحمد — موقع منتجات التنظيف

موقع كتالوج منتجات وعربة تسوق بسيطة لمحل الحمد لمنتجات التنظيف.  
مبني بـ **Next.js 14 (App Router)** + **TypeScript** + **Tailwind CSS** + **Prisma/SQLite**.

---

## الإعداد المحلي

### المتطلبات

- Node.js 20 أو أحدث
- npm 9 أو أحدث

### خطوات التشغيل

```bash
# 1. استنساخ المشروع
git clone <رابط-المشروع>
cd alhamd

# 2. تثبيت الحزم
npm install

# 3. إنشاء ملف البيئة
copy .env.example .env
# ثم افتح .env وعدّل القيم حسب بيئتك

# 4. إنشاء قاعدة البيانات وتطبيق الـ migrations
npx prisma migrate dev --name init

# 5. تعبئة قاعدة البيانات ببيانات تجريبية
npm run seed

# 6. تشغيل بيئة التطوير
npm run dev
```

افتح المتصفح على: `http://localhost:3000`

---

## أوامر قاعدة البيانات

| الأمر | الوصف |
|-------|-------|
| `npx prisma migrate dev --name <اسم>` | إنشاء وتطبيق migration جديد في بيئة التطوير |
| `npx prisma migrate deploy` | تطبيق الـ migrations في الإنتاج |
| `npx prisma db push` | مزامنة الـ schema مباشرة (بدون migration — للتطوير السريع فقط) |
| `npm run seed` | تعبئة قاعدة البيانات بالبيانات التجريبية |
| `npx prisma studio` | فتح واجهة إدارة قاعدة البيانات في المتصفح |
| `npx prisma generate` | إعادة توليد Prisma Client بعد تعديل الـ schema |

---

## متغيرات البيئة

| المتغير | الوصف |
|---------|-------|
| `DATA_DIR` | المجلد الذي يحتوي على قاعدة البيانات والصور (مثال: `./data`) |
| `DATABASE_URL` | رابط قاعدة البيانات (مثال: `file:./data/alhamd.db`) |
| `ADMIN_PASSWORD` | كلمة مرور لوحة التحكم |
| `SESSION_SECRET` | مفتاح سري لتوقيع الكوكيز (32 حرف على الأقل) |
| `WHATSAPP_NUMBER` | رقم واتساب المحل بكود الدولة بدون `+` (مثال: `201012345678`) |

---

## النشر على خادم بقرص دائم (Persistent Disk)

هذا المشروع مصمم للنشر على أي خادم يدعم قرص بيانات دائم (مثل Railway أو Render أو VPS عادي).

### خطوات النشر

1. **تحضير البيئة على الخادم:**

   ```bash
   # تثبيت الحزم
   npm install

   # تعيين متغيرات البيئة (مثال على Render/Railway: من لوحة التحكم)
   # DATA_DIR=/mnt/data
   # DATABASE_URL=file:/mnt/data/alhamd.db
   # ADMIN_PASSWORD=كلمة_مرور_قوية
   # SESSION_SECRET=مفتاح_سري_طويل_عشوائي
   # WHATSAPP_NUMBER=201012345678
   ```

2. **تطبيق الـ migrations:**

   ```bash
   npx prisma migrate deploy
   ```

3. **البناء والتشغيل:**

   ```bash
   npm run build
   npm run start
   ```

### ملاحظات مهمة

- مجلد `data/` يجب أن يكون على القرص الدائم وليس داخل حاوية ephemeral.
- ملف `.env` وملفات `data/` مضافة في `.gitignore` ولا تُرفع على Git أبدًا.
- في حالة استخدام Docker، قم بـ mount المجلد: `-v /host/data:/app/data`.

---

## هيكل المشروع

```
alhamd/
├── data/                   ← قاعدة البيانات والصور (خارج Git)
│   ├── alhamd.db
│   └── uploads/
├── prisma/
│   ├── schema.prisma       ← تعريف الـ models
│   └── seed.ts             ← بيانات تجريبية
├── src/
│   ├── app/                ← صفحات Next.js (App Router)
│   ├── components/         ← مكونات React
│   └── lib/
│       ├── prisma.ts       ← Prisma Client singleton
│       ├── site-config.ts  ← إعدادات الموقع (اسم، هاتف، عنوان...)
│       └── utils.ts        ← دوال مساعدة (تنسيق الأسعار...)
├── .env.example
└── README.md
```
