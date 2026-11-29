/**
 * Adds the category list below to the Category table.
 *
 * - Never deletes or modifies existing categories or products.
 * - Skips any category whose name OR slug already exists (no upsert/update).
 * - sortOrder continues after the highest existing value.
 * - Safe to re-run: already-present categories are just skipped.
 */
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const entries = [
  ['منظفات ملابس', 'laundry-detergents'],
  ['مزيلات بقع', 'stain-removers'],
  ['كماليات نظافة البيت', 'home-cleaning-accessories'],
  ['مطهرات وملمعات', 'disinfectants-polishes'],
  ['معطرات', 'fragrances'],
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
  const existing = await prisma.category.findMany({
    select: { name: true, slug: true, sortOrder: true },
  })
  const existingNames = new Set(existing.map((c) => c.name.trim()))
  const existingSlugs = new Set(existing.map((c) => c.slug))

  let sortOrder = existing.reduce((max, c) => Math.max(max, c.sortOrder), 0)
  let added = 0
  let skipped = 0

  for (const [name, slug] of entries) {
    const trimmed = name.trim()
    if (existingNames.has(trimmed)) {
      console.log(`↷ skipped (name exists): ${trimmed}`)
      skipped++
      continue
    }
    if (existingSlugs.has(slug)) {
      console.log(`↷ skipped (slug exists): ${trimmed} [${slug}]`)
      skipped++
      continue
    }
    await prisma.category.create({
      data: { name: trimmed, slug, sortOrder: ++sortOrder },
    })
    console.log(`✓ added: ${trimmed} [${slug}] sortOrder=${sortOrder}`)
    added++
  }

  console.log(`\n===== RESULT =====`)
  console.log(`added:   ${added}`)
  console.log(`skipped: ${skipped}`)

  const all = await prisma.category.findMany({
    orderBy: { sortOrder: 'asc' },
    select: { name: true, slug: true, sortOrder: true },
  })
  console.log(`\n===== ALL CATEGORIES (${all.length}) =====`)
  for (const c of all) {
    console.log(`${String(c.sortOrder).padStart(3)} | ${c.name} [${c.slug}]`)
  }
}

main()
  .catch((e) => {
    console.error('خطأ:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
