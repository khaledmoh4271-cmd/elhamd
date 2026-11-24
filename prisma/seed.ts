import 'dotenv/config'
import path from 'path'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from '@prisma/client'

const dataDir = process.env.DATA_DIR ?? './data'
const dbPath = path.resolve(process.cwd(), dataDir, 'alhamd.db')
const adapter = new PrismaBetterSqlite3({ url: dbPath })
const prisma = new PrismaClient({ adapter })

const categories = [
  { name: 'منظفات الأرضيات', slug: 'floor-cleaners', sortOrder: 1 },
  { name: 'منظفات المطبخ', slug: 'kitchen-cleaners', sortOrder: 2 },
  { name: 'منظفات الحمامات', slug: 'bathroom-cleaners', sortOrder: 3 },
  { name: 'معطرات الجو', slug: 'air-fresheners', sortOrder: 4 },
  { name: 'أدوات التنظيف', slug: 'cleaning-tools', sortOrder: 5 },
]

const products = [
  // منظفات الأرضيات
  {
    name: 'منظف أرضيات بالليمون الحمد',
    slug: 'floor-cleaner-lemon',
    description: 'منظف أرضيات مركز برائحة الليمون المنعشة، يلمع الأرضيات ويزيل البقع الصعبة بكل سهولة.',
    price: 2500,
    categorySlug: 'floor-cleaners',
    isAvailable: true,
    isFeatured: true,
  },
  {
    name: 'منظف أرضيات بالورد الحمد',
    slug: 'floor-cleaner-rose',
    description: 'منظف أرضيات برائحة الورد الجميلة، يترك أرضيتك نظيفة ولامعة طوال اليوم.',
    price: 2500,
    categorySlug: 'floor-cleaners',
    isAvailable: true,
    isFeatured: false,
  },
  {
    name: 'منظف أرضيات مضاد للبكتيريا',
    slug: 'floor-cleaner-antibacterial',
    description: 'منظف أرضيات بتركيبة مضادة للبكتيريا والجراثيم، آمن على العائلة والأطفال.',
    price: 3000,
    categorySlug: 'floor-cleaners',
    isAvailable: true,
    isFeatured: false,
  },
  // منظفات المطبخ
  {
    name: 'سائل جلي الحمد الأصلي',
    slug: 'dish-soap-original',
    description: 'سائل جلي مركز بتركيبة قوية تزيل الدهون وتترك الأواني لامعة، برائحة الليمون.',
    price: 1500,
    categorySlug: 'kitchen-cleaners',
    isAvailable: true,
    isFeatured: true,
  },
  {
    name: 'منظف سطح المطبخ الحمد',
    slug: 'kitchen-surface-cleaner',
    description: 'سبراي منظف لأسطح المطبخ، يزيل البقع والدهون ببخة واحدة ويعقم السطح.',
    price: 2000,
    categorySlug: 'kitchen-cleaners',
    isAvailable: true,
    isFeatured: false,
  },
  {
    name: 'مزيل الدهون الحمد القوي',
    slug: 'degreaser-strong',
    description: 'مزيل دهون فائق القوة للمطبخ، يزيل أصعب البقع من البوتاجاز والأفران.',
    price: 3500,
    categorySlug: 'kitchen-cleaners',
    isAvailable: true,
    isFeatured: false,
  },
  // منظفات الحمامات
  {
    name: 'منظف حمامات الحمد المكثف',
    slug: 'bathroom-cleaner-intensive',
    description: 'منظف حمامات مكثف يزيل الترسبات الكلسية والبقع الصعبة ويترك الحمام يلمع.',
    price: 2800,
    categorySlug: 'bathroom-cleaners',
    isAvailable: true,
    isFeatured: true,
  },
  {
    name: 'منظف المراحيض الحمد بالصنوبر',
    slug: 'toilet-cleaner-pine',
    description: 'سائل منظف ومعقم للمراحيض برائحة الصنوبر المنعشة، يقضي على الجراثيم والبكتيريا.',
    price: 1800,
    categorySlug: 'bathroom-cleaners',
    isAvailable: true,
    isFeatured: false,
  },
  // معطرات الجو
  {
    name: 'معطر جو الحمد بالعود',
    slug: 'air-freshener-oud',
    description: 'معطر جو بأصالة عبق العود الشرقي، يملأ المكان برائحة فاخرة تدوم طويلاً.',
    price: 4500,
    categorySlug: 'air-fresheners',
    isAvailable: true,
    isFeatured: true,
  },
  {
    name: 'معطر جو الحمد بالياسمين',
    slug: 'air-freshener-jasmine',
    description: 'معطر جو بأزهار الياسمين الطبيعية، رائحة منعشة وخفيفة مناسبة لكل غرفة.',
    price: 3500,
    categorySlug: 'air-fresheners',
    isAvailable: true,
    isFeatured: false,
  },
  // أدوات التنظيف
  {
    name: 'مكنسة ميكروفايبر الحمد',
    slug: 'microfiber-mop',
    description: 'مكنسة ميكروفايبر عالية الجودة تلتقط الغبار والأوساخ بكفاءة عالية دون خدش الأرضيات.',
    price: 8500,
    categorySlug: 'cleaning-tools',
    isAvailable: true,
    isFeatured: false,
  },
  {
    name: 'إسفنجة شبكية الحمد مجموعة 5 قطع',
    slug: 'scrub-sponge-5pack',
    description: 'مجموعة إسفنجات شبكية مزدوجة الوجه للجلي والتنظيف، متينة وطويلة العمر.',
    price: 1200,
    categorySlug: 'cleaning-tools',
    isAvailable: true,
    isFeatured: false,
  },
]

async function main() {
  console.log('🌱 بدء تهيئة قاعدة البيانات...')

  await prisma.orderItem.deleteMany()
  await prisma.order.deleteMany()
  await prisma.product.deleteMany()
  await prisma.category.deleteMany()

  for (const cat of categories) {
    await prisma.category.create({ data: cat })
  }
  console.log(`✅ تم إضافة ${categories.length} تصنيفات`)

  for (const product of products) {
    const { categorySlug, ...productData } = product
    const category = await prisma.category.findUniqueOrThrow({
      where: { slug: categorySlug },
    })
    await prisma.product.create({
      data: { ...productData, categoryId: category.id },
    })
  }
  console.log(`✅ تم إضافة ${products.length} منتجات`)
  console.log('🎉 اكتملت تهيئة قاعدة البيانات بنجاح!')
}

main()
  .catch((e) => {
    console.error('❌ خطأ في تهيئة قاعدة البيانات:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
