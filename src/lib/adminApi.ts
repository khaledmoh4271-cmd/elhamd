/**
 * Generic helpers shared by all admin write API routes (products, orders, …).
 *
 * `guardAdmin` centralises the same `isAdmin` + `checkOrigin` checks used by
 * the products API so every admin PATCH/PUT/POST/DELETE enforces auth + same
 * origin identically. Server-only.
 */
import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { isAdmin, checkOrigin } from './auth'

/**
 * Returns an error response (401/403) when the request is not from a
 * logged-in admin or not same-origin, otherwise null. Use at the top of every
 * admin write route handler:
 *
 *   const blocked = await guardAdmin(req); if (blocked) return blocked
 */
export async function guardAdmin(req: NextRequest): Promise<NextResponse | null> {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!checkOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return null
}

/** Standard 400 for an unparseable id. */
export function badIdResponse(): NextResponse {
  return NextResponse.json({ error: 'Bad id' }, { status: 400 })
}
