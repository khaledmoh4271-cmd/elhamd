/**
 * PUT /api/admin/account/password — change the admin password.
 *
 * Protected by guardAdmin (isAdmin + checkOrigin).
 * Rate-limited independently from the login route.
 * On success: hashes the new password with scrypt, upserts AdminCredential
 * (incrementing passwordVersion), then re-issues the session cookie with the
 * new version so the current admin stays logged in while all other sessions
 * (old tokens) become invalid immediately.
 *
 * Passwords are never logged.
 */
import { NextRequest, NextResponse } from 'next/server'
import { guardAdmin } from '@/lib/adminApi'
import {
  checkPasswordWithDb,
  hashPassword,
  setSessionCookieWithVersion,
  getClientIp,
  pwChangeRateLimitAllow,
  pwChangeRecordFailure,
  pwChangeClearFailures,
} from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { strings } from '@/lib/strings'

export async function PUT(req: NextRequest): Promise<NextResponse> {
  // Auth guard — must be logged-in admin from same origin
  const blocked = await guardAdmin(req)
  if (blocked) return blocked

  // Rate limit — 5 wrong-current-password attempts per 15 min
  const ip = getClientIp(req)
  if (!pwChangeRateLimitAllow(ip)) {
    return NextResponse.json(
      { error: strings.adminErrPasswordRateLimit },
      { status: 429 },
    )
  }

  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: strings.adminErrServer }, { status: 400 })
  }

  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : ''
  const newPassword     = typeof body.newPassword     === 'string' ? body.newPassword     : ''
  const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : ''

  // ── Field-level validation ────────────────────────────────────────────────────

  const errors: Record<string, string> = {}

  if (!currentPassword) {
    errors.currentPassword = strings.adminErrCurrentPasswordWrong
  }

  if (newPassword.length < 10) {
    errors.newPassword = strings.adminErrNewPasswordLength
  } else if (newPassword === currentPassword) {
    errors.newPassword = strings.adminErrNewPasswordSame
  }

  if (confirmPassword !== newPassword) {
    errors.confirmPassword = strings.adminErrConfirmPasswordMismatch
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ errors }, { status: 400 })
  }

  // ── Verify current password ───────────────────────────────────────────────────

  const currentOk = await checkPasswordWithDb(currentPassword)
  if (!currentOk) {
    pwChangeRecordFailure(ip)
    return NextResponse.json(
      { errors: { currentPassword: strings.adminErrCurrentPasswordWrong } },
      { status: 400 },
    )
  }

  pwChangeClearFailures(ip)

  // ── Hash new password and persist ────────────────────────────────────────────

  const passwordHash = await hashPassword(newPassword)

  const updated = await prisma.adminCredential.upsert({
    where:  { id: 1 },
    update: { passwordHash, passwordVersion: { increment: 1 } },
    create: { id: 1, passwordHash, passwordVersion: 1 },
  })

  // ── Re-issue session so the current admin stays logged in ─────────────────────

  await setSessionCookieWithVersion(updated.passwordVersion)

  return NextResponse.json({ ok: true })
}
