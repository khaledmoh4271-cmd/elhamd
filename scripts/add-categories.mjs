import 'dotenv/config'
import path from 'path'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from '@prisma/client'

const dataDir = process.env.DATA_DIR ?? './data'
const dbPath = path.resolve(process.cwd(), dataDir, 'alhamd.db')
const adapter = new PrismaBetterSqlite3({ url: dbPath })
const prisma = new PrismaClient({ adapter })

const names = [
  ['منظفات ملابس', 'laundry-detergents'],
  ['مزيلات بقع', 'stain-removers'],
  ['كماليات نظافة البيت', 'home-cleaning-accessories'],
  ['مطهرات وملمعات', 'disinfectants-polishes'],
  ['سائل أطباق', 'dish-soap'],
  ['منعم ومعطر للأقمشة', 'fabric-softeners'],
  ['مبيدات الحشرات', 'insecticides'],
  ['سائل استحمام وغسول يدين', 'shower-gel-hand-wash'],
  ['صابون', 'soap'],
  ['الفوط الصحية', 'sanitary-pads'],
  ['ورقيات', 'paper-products'],
  ['حفاضات أطفال', 'baby-diapers'],
  ['فرش ومعجون أسنان', 'toothbrush-toothpaste'],
  ['أدوات حلاقة', 'shaving-tools'],
  ['كريم وجل للشعر', 'hair-cream-gel'],
  ['شامبو', 'shampoo'],
  ['عناية بالجسم والبشرة', 'body-skin-care'],
  ['صبغة وحنة', 'hair-dye-henna'],
  ['أدوات منزلية', 'household-tools'],
  ['مستهلكات وبطاريات', 'consumables-batteries'],
  ['بخور', 'incense'],
  ['سوائل منظفات الحمد', 'alhamd-liquids'],
]

async function main() {
  let sortOrder = 6
  for (const [name, slug] of names) {
    await prisma.category.upsert({
      where: { slug },
      update: {},
      create: { name, slug, sortOrder },
    })
    sortOrder++
  }
  const total = await prisma.category.count()
  console.log('تمت إضافة الأقسام. إجمالي الأقسام الآن:', total)
}

main()
  .catch((e) => {
    console.error('خطأ:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
