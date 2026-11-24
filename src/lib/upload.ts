/**
 * Server-side image upload helper — no third-party library.
 * Magic-byte validation, random filename, path-traversal guard.
 */
import 'server-only'
import path from 'node:path'
import fs from 'node:fs'
import crypto from 'node:crypto'

const MAX_SIZE = 2 * 1024 * 1024 // 2 MB

const MAGIC: Array<{ ext: string; check: (b: Buffer) => boolean }> = [
  {
    ext: 'jpg',
    check: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: 'png',
    check: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
      b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a,
  },
  {
    ext: 'webp',
    check: (b) =>
      b.length >= 12 &&
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && // RIFF
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,  // WEBP
  },
]

function detectType(buf: Buffer): string | null {
  for (const { ext, check } of MAGIC) if (check(buf)) return ext
  return null
}

function getUploadsDir(): string {
  const dataDir = process.env.DATA_DIR ?? './data'
  const dir = path.resolve(process.cwd(), dataDir, 'uploads')
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  return dir
}

export type UploadResult =
  | { ok: true; relativePath: string }
  | { ok: false; error: 'too-large' | 'bad-type' | 'traversal' }

export async function saveUpload(file: File): Promise<UploadResult> {
  if (file.size > MAX_SIZE) return { ok: false, error: 'too-large' }

  const buf = Buffer.from(await file.arrayBuffer())
  const ext = detectType(buf)
  if (!ext) return { ok: false, error: 'bad-type' }

  // 32 hex chars (16 random bytes) + detected extension — never the client filename
  const name = `${crypto.randomBytes(16).toString('hex')}.${ext}`
  if (!/^[0-9a-f]{32}\.[a-z]+$/.test(name)) return { ok: false, error: 'traversal' }

  const uploadsDir = getUploadsDir()
  const dest = path.join(uploadsDir, name)
  if (!dest.startsWith(uploadsDir + path.sep)) return { ok: false, error: 'traversal' }

  fs.writeFileSync(dest, buf)
  return { ok: true, relativePath: `uploads/${name}` }
}

/**
 * Deletes a stored upload by its relative path (e.g. "uploads/abc123.jpg").
 * Only deletes files that resolve inside the uploads directory.
 */
export function deleteUpload(relativePath: string): void {
  if (!relativePath) return
  const uploadsDir = getUploadsDir()
  // relativePath is relative to DATA_DIR, e.g. "uploads/abc.jpg"
  const stripped = relativePath.replace(/^\/+/, '')
  const resolved = path.resolve(uploadsDir, '..', stripped)
  if (!resolved.startsWith(uploadsDir + path.sep)) return
  try {
    if (fs.existsSync(resolved)) fs.unlinkSync(resolved)
  } catch { /* best-effort */ }
}
