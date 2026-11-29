/**
 * Category update — idempotent, safe to re-run.
 *
 * The previous run already:
 *   - deleted laundry-detergents
 *   - created the 4 laundry cats at sortOrder 1-4
 *   - renumbered the rest 5-31
 *
 * The only remaining change: rename slug 'bleach' from
 * "كلور أبيض وألوان" to "كلور أبيض & ألوان".
 *
 * All other steps are still run with upsert/update so the script is
 * fully idempotent if run again from scratch on a fresh DB.
 */
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma  = new PrismaClient({ adapter })

// ── Safety check for laundry-detergents ───────────────────────────────────────

const laundry = await prisma.category.findUnique({
  where: { slug: 'laundry-detergents' },
  include: { products: true },
})
if (laundry) {
  if (laundry.products.length > 0) {
    console.error('STOP: laundry-detergents has', laundry.products.length, 'product(s):')
    laundry.products.forEach(p => console.error(' -', p.name, '(id', p.id + ')'))
    console.error('Aborting — no changes made.')
    await prisma.$disconnect()
    process.exit(1)
  }
  await prisma.category.delete({ where: { slug: 'laundry-detergents' } })
  console.log('✓ deleted: منظفات ملابس [laundry-detergents]')
} else {
  console.log('  (laundry-detergents already gone — nothing to delete)')
}

// ── Upsert the 4 first categories at sortOrder 1-4 ────────────────────────────

const FIRST_FOUR = [
  { slug: 'laundry-powder-regular',   name: 'مسحوق غسيل ملابس بودرة عادي',       sortOrder: 1 },
  { slug: 'laundry-powder-automatic', name: 'مسحوق غسيل ملابس بودرة أوتوماتيك', sortOrder: 2 },
  { slug: 'laundry-gel',              name: 'مسحوق غسيل ملابس جل',               sortOrder: 3 },
  { slug: 'bleach',                   name: 'كلور أبيض & ألوان',                 sortOrder: 4 },
]

for (const { slug, name, sortOrder } of FIRST_FOUR) {
  const result = await prisma.category.upsert({
    where: { slug },
    create: { name, slug, sortOrder },
    update: { name, sortOrder },
  })
  console.log(`✓ upsert [${sortOrder}]: ${result.name} [${slug}]`)
}

// ── Renumber everything else starting at sortOrder 5 ─────────────────────────

const firstSlugs = new Set(FIRST_FOUR.map(c => c.slug))
const others = await prisma.category.findMany({
  where: { slug: { notIn: [...firstSlugs] } },
  orderBy: { sortOrder: 'asc' },
})

for (let i = 0; i < others.length; i++) {
  const sortOrder = FIRST_FOUR.length + 1 + i   // 5, 6, 7, ...
  if (others[i].sortOrder !== sortOrder) {
    await prisma.category.update({
      where: { id: others[i].id },
      data: { sortOrder },
    })
  }
}
console.log(`✓ verified/renumbered ${others.length} remaining categories (5–${FIRST_FOUR.length + others.length})`)

// ── Final verification ────────────────────────────────────────────────────────

const finalCats  = await prisma.category.findMany({ orderBy: { sortOrder: 'asc' } })
const prodCount  = await prisma.product.count()
const orderCount = await prisma.order.count()
const itemCount  = await prisma.orderItem.count()

console.log('\n===== FINAL CATEGORIES (' + finalCats.length + ') =====')
for (const c of finalCats) {
  console.log(String(c.sortOrder).padStart(3), '|', c.name, `[${c.slug}]`)
}

console.log('\n===== UNCHANGED COUNTS =====')
console.log('  products:  ', prodCount)
console.log('  orders:    ', orderCount)
console.log('  orderItems:', itemCount)

await prisma.$disconnect()
