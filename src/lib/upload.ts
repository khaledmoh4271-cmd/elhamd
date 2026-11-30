/**
 * Server-side image upload helper — uploads to Supabase Storage.
 * Magic-byte validation, random filename.
 */
import 'server-only'
import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const MAX_SIZE = 2 * 1024 * 1024 // 2 MB
const BUCKET = 'uploads'

export const SUPABASE_URL =
  process.env.SUPABASE_URL ?? 'https://xnorfmdnttvileeydjaw.supabase.co'

function getClient() {
  const key = process.env.SUPABASE_SERVICE_KEY
  if (!key) throw new Error('SUPABASE_SERVICE_KEY is not set')
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false } })
}

const MAGIC: Array<{ ext: string; mime: string; check: (b: Buffer) => boolean }> = [
  {
    ext: 'jpg',
    mime: 'image/jpeg',
    check: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: 'png',
    mime: 'image/png',
    check: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
      b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a,
  },
  {
    ext: 'webp',
    mime: 'image/webp',
    check: (b) =>
      b.length >= 12 &&
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
]

function detectType(buf: Buffer): { ext: string; mime: string } | null {
  for (const { ext, mime, check } of MAGIC) if (check(buf)) return { ext, mime }
  return null
}

export type UploadResult =
  | { ok: true; relativePath: string }
  | { ok: false; error: 'too-large' | 'bad-type' | 'traversal' }

export async function saveUpload(file: File): Promise<UploadResult> {
  if (file.size > MAX_SIZE) return { ok: false, error: 'too-large' }

  const buf = Buffer.from(await file.arrayBuffer())
  const type = detectType(buf)
  if (!type) return { ok: false, error: 'bad-type' }

  const name = `${crypto.randomBytes(16).toString('hex')}.${type.ext}`
  if (!/^[0-9a-f]{32}\.[a-z]+$/.test(name)) return { ok: false, error: 'traversal' }

  const { error } = await getClient()
    .storage.from(BUCKET)
    .upload(name, buf, { contentType: type.mime, upsert: false })
  if (error) {
    console.error('Supabase upload failed:', error.message)
    return { ok: false, error: 'bad-type' }
  }

  // Same stored shape as before: "uploads/<file>"
  return { ok: true, relativePath: `uploads/${name}` }
}

/**
 * Deletes a stored upload by its relative path (e.g. "uploads/abc123.jpg").
 */
export async function deleteUpload(relativePath: string): Promise<void> {
  if (!relativePath) return
  const name = relativePath.replace(/^\/+/, '').replace(/^uploads\/+/, '')
  if (!/^[0-9a-f]{32}\.[a-z]+$/.test(name)) return
  try {
    await getClient().storage.from(BUCKET).remove([name])
  } catch {
    /* best-effort */
  }
}