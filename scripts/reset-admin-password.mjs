/**
 * Recovery script: deletes the stored AdminCredential row so the .env
 * ADMIN_PASSWORD takes effect again.
 *
 * Usage:
 *   npm run reset-admin-password
 *
 * Requires DATABASE_URL in the environment (or .env file).
 * Does NOT touch any other table — products, orders and categories are left untouched.
 */
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

async function main() {
  const row = await prisma.adminCredential.findUnique({ where: { id: 1 } })

  if (!row) {
    console.log('No stored admin credential found — the .env ADMIN_PASSWORD is already active.')
    return
  }

  await prisma.adminCredential.delete({ where: { id: 1 } })
  console.log('✓ Stored admin credential deleted.')
  console.log('  The .env ADMIN_PASSWORD is now active again.')
  console.log('  All existing admin sessions have been invalidated.')
}

main()
  .catch((e) => {
    console.error('Error:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
