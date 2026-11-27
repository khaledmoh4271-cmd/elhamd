/**
 * Recovery script: deletes the stored AdminCredential row so the .env
 * ADMIN_PASSWORD takes effect again.
 *
 * Usage:
 *   npm run reset-admin-password
 *
 * The script reads DATA_DIR from the environment (or defaults to ./data)
 * to locate the same database file the app uses. It does NOT touch any
 * other table — products, orders and categories are left untouched.
 */

import Database from 'better-sqlite3'
import { resolve, join } from 'path'
import { existsSync } from 'fs'

// Resolve the DB path the same way prisma.ts does.
const dataDir = process.env.DATA_DIR ?? './data'
const dbPath  = resolve(process.cwd(), dataDir, 'alhamd.db')

if (!existsSync(dbPath)) {
  console.error(`Database file not found: ${dbPath}`)
  console.error('Make sure you are running this from the project root.')
  process.exit(1)
}

const db = new Database(dbPath)

// Check whether the table exists at all (it may not if the migration has not
// been applied yet — the app would not have started in that case either).
const tableExists = db
  .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='AdminCredential'`)
  .get()

if (!tableExists) {
  console.log('AdminCredential table does not exist — nothing to reset.')
  db.close()
  process.exit(0)
}

const row = db.prepare('SELECT id FROM AdminCredential WHERE id = 1').get()

if (!row) {
  console.log('No stored admin credential found — the .env ADMIN_PASSWORD is already active.')
  db.close()
  process.exit(0)
}

db.prepare('DELETE FROM AdminCredential WHERE id = 1').run()
console.log('✓ Stored admin credential deleted.')
console.log('  The .env ADMIN_PASSWORD is now active again.')
console.log('  All existing admin sessions have been invalidated.')

db.close()
