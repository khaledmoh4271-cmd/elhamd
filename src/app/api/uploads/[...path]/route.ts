import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs'

// Resolve the directory where uploads live once at module load time.
const DATA_DIR = process.env.DATA_DIR ?? './data'
const UPLOADS_DIR = path.resolve(process.cwd(), DATA_DIR, 'uploads')

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { path: string[] } },
): Promise<NextResponse> {
  // Join and resolve the requested path.
  const joined = params.path.join('/')
  const resolved = path.resolve(UPLOADS_DIR, joined)

  // Path-traversal guard: the resolved path must start with the uploads directory.
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) && resolved !== UPLOADS_DIR) {
    return new NextResponse('Forbidden', { status: 403 })
  }

  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    return new NextResponse('Not Found', { status: 404 })
  }

  const ext = path.extname(resolved).toLowerCase()
  const contentType = MIME[ext] ?? 'application/octet-stream'

  const buffer = fs.readFileSync(resolved)
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
