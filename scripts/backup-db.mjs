/**
 * One-off backup: dumps every table to a timestamped JSON file before
 * the category update runs. Restore manually if anything goes wrong.
 */
import 'dotenv/config'
import { writeFileSync } from 'fs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

async function main() {
  const [categories, products, orders, orderItems, siteSettings, adminCredential] =
    await Promise.all([
      prisma.category.findMany(),
      prisma.product.findMany(),
      prisma.order.findMany(),
      prisma.orderItem.findMany(),
      prisma.siteSettings.findMany(),
      prisma.adminCredential.findMany(),
    ])

  const dump = {
    createdAt: new Date().toISOString(),
    counts: {
      categories: categories.length,
      products: products.length,
      orders: orders.length,
      orderItems: orderItems.length,
    },
    categories,
    products,
    orders,
    orderItems,
    siteSettings,
    adminCredential,
  }

  const file = `data/backup-before-category-update.json`
  writeFileSync(file, JSON.stringify(dump, null, 2))
  console.log('✓ backup written to', file)
  console.log('  categories:', categories.length)
  console.log('  products:  ', products.length)
  console.log('  orders:    ', orders.length)
  console.log('  orderItems:', orderItems.length)
}

main()
  .catch((e) => {
    console.error('backup failed:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
