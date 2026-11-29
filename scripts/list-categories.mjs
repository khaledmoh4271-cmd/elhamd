import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const cats = await prisma.category.findMany({ orderBy: { sortOrder: 'asc' } })
for (const c of cats) console.log(String(c.sortOrder).padStart(3), '|', c.name, `[${c.slug}]`)
console.log('\ntotal:', cats.length)

await prisma.$disconnect()
