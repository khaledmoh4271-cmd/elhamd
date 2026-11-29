import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const cat = await prisma.category.findUnique({
  where: { slug: 'laundry-detergents' },
  include: { products: true },
})

if (!cat) {
  console.log('category not found')
} else {
  console.log('name:', cat.name)
  console.log('product count:', cat.products.length)
  for (const p of cat.products) console.log(' -', p.name, '(id', p.id + ')')
}

await prisma.$disconnect()
