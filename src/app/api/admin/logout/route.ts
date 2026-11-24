import { NextRequest, NextResponse } from 'next/server'
import { clearSessionCookie, checkOrigin } from '@/lib/auth'

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!checkOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  await clearSessionCookie()
  return NextResponse.json({ ok: true })
}
