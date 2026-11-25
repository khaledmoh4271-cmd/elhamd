/**
 * Authentication helpers for the admin area.
 * No third-party auth library — pure node:crypto + Web platform.
 */
import 'server-only'
import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { NextRequest } from 'next/server'

// ── Config validation ──────────────────────────────────────────────────────────

const KNOWN_WEAK_PASSWORDS = ['admin123dev', 'your_strong_password_here']

export type ConfigStatus = 'ok' | 'weak-password' | 'weak-secret'

export function getConfigStatus(): ConfigStatus {
  const pw = process.env.ADMIN_PASSWORD ?? ''
  const secret = process.env.SESSION_SECRET ?? ''

  if (
    secret.length < 32 ||
    secret === 'your_session_secret_at_least_32_characters_long'
  ) {
    return 'weak-secret'
  }

  if (
    pw.length < 12 ||
    KNOWN_WEAK_PASSWORDS.includes(pw)
  ) {
    return 'weak-password'
  }

  return 'ok'
}

// ── HMAC-SHA256 helpers ────────────────────────────────────────────────────────

const COOKIE_NAME = 'admin_session'
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000 // 8 hours

function getSecret(): Buffer {
  const secret = process.env.SESSION_SECRET ?? ''
  return Buffer.from(secret, 'utf8')
}

function hmacSign(data: string): string {
  return crypto.createHmac('sha256', getSecret()).update(data).digest('base64url')
}

function timingSafeEqual(a: string, b: string): boolean {
  // Always compare same-length buffers
  const ba = Buffer.from(a.padEnd(128), 'utf8')
  const bb = Buffer.from(b.padEnd(128), 'utf8')
  // If the padded lengths differ, also fail — but only after the constant-time compare
  const lengthOk = a.length === b.length
  return crypto.timingSafeEqual(ba.slice(0, 128), bb.slice(0, 128)) && lengthOk
}

// Token format: base64url(payload)|signature
// Payload: JSON { exp: number }
function createToken(): string {
  const payload = JSON.stringify({ exp: Date.now() + SESSION_DURATION_MS })
  const encoded = Buffer.from(payload).toString('base64url')
  const sig = hmacSign(encoded)
  return `${encoded}.${sig}`
}

export type VerifyResult = { valid: true } | { valid: false; reason: string }

export function verifyToken(token: string): VerifyResult {
  const dot = token.lastIndexOf('.')
  if (dot < 1) return { valid: false, reason: 'malformed' }

  const encoded = token.slice(0, dot)
  const sig = token.slice(dot + 1)

  // Constant-time signature check
  const expectedSig = hmacSign(encoded)
  if (!timingSafeEqual(sig, expectedSig)) {
    return { valid: false, reason: 'bad-sig' }
  }

  // Decode payload
  let payload: { exp: number }
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as { exp: number }
  } catch {
    return { valid: false, reason: 'bad-payload' }
  }

  if (typeof payload.exp !== 'number' || Date.now() >= payload.exp) {
    return { valid: false, reason: 'expired' }
  }

  return { valid: true }
}

// ── Password check ─────────────────────────────────────────────────────────────

export function checkPassword(candidate: string): boolean {
  const pw = process.env.ADMIN_PASSWORD ?? ''
  // Hash both sides so timingSafeEqual works on equal-length buffers
  const hashCandidate = crypto.createHash('sha256').update(candidate).digest()
  const hashStored = crypto.createHash('sha256').update(pw).digest()
  return crypto.timingSafeEqual(hashCandidate, hashStored)
}
export function checkUsername(candidate: string): boolean {
  const user = process.env.ADMIN_USERNAME ?? ''
  if (user.length < 3) return false
  const hashCandidate = crypto.createHash('sha256').update(candidate).digest()
  const hashStored = crypto.createHash('sha256').update(user).digest()
  return crypto.timingSafeEqual(hashCandidate, hashStored)
}
// ── Cookie helpers ─────────────────────────────────────────────────────────────

function cookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true,
    sameSite: 'strict' as const,
    path: '/',
    secure: isProduction,
    maxAge: SESSION_DURATION_MS / 1000,
  }
}

export async function setSessionCookie(): Promise<void> {
  const token = createToken()
  const jar = await cookies()
  jar.set(COOKIE_NAME, token, cookieOptions())
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies()
  jar.set(COOKIE_NAME, '', { ...cookieOptions(), maxAge: 0 })
}

// ── requireAdmin ───────────────────────────────────────────────────────────────
// Use in Server Components and Route Handlers.
// - In Server Components: call without argument; it redirects on failure.
// - In Route Handlers: call with the request and handle the returned boolean.

export async function requireAdmin(): Promise<void> {
  const jar = await cookies()
  const token = jar.get(COOKIE_NAME)?.value ?? ''
  const result = verifyToken(token)
  if (!result.valid) {
    redirect('/admin/login')
  }
}

/** Returns true when the session cookie is valid — for use in Route Handlers. */
export async function isAdmin(): Promise<boolean> {
  const jar = await cookies()
  const token = jar.get(COOKIE_NAME)?.value ?? ''
  return verifyToken(token).valid
}

// ── Origin / Host CSRF check ───────────────────────────────────────────────────

/**
 * Returns true when the Origin (or Referer) header matches the Host.
 * Must be called on every admin POST/PUT/DELETE route handler.
 */
export function checkOrigin(req: NextRequest): boolean {
  const host = req.headers.get('host') ?? ''
  const origin = req.headers.get('origin')

  if (origin) {
    // origin is like "https://example.com" or "http://localhost:3000"
    const originHost = origin.replace(/^https?:\/\//, '')
    return originHost === host
  }

  // Fall back to Referer
  const referer = req.headers.get('referer') ?? ''
  if (referer) {
    try {
      const refHost = new URL(referer).host
      return refHost === host
    } catch {
      return false
    }
  }

  // No origin/referer — allow only same-host fetch (SameSite=Strict already blocks cross-site)
  // but reject foreign requests
  return false
}

// ── Login rate limiter ─────────────────────────────────────────────────────────

const LOGIN_WINDOW_MS = 15 * 60 * 1000 // 15 minutes
const LOGIN_MAX_FAILURES = 5

interface FailEntry {
  count: number
  resetAt: number
}

const loginFailMap = new Map<string, FailEntry>()

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) {
    const first = fwd.split(',')[0].trim()
    if (first.length <= 45 && /^[\x21-\x7e]+$/.test(first)) return first
  }
  return 'unknown'
}

/** Returns true when the IP is allowed to attempt login. */
export function loginRateLimitAllow(ip: string): boolean {
  const now = Date.now()
  const entry = loginFailMap.get(ip)
  if (!entry || now >= entry.resetAt) return true
  return entry.count < LOGIN_MAX_FAILURES
}

/** Record a failed login attempt. */
export function loginRecordFailure(ip: string): void {
  const now = Date.now()
  const entry = loginFailMap.get(ip)
  if (!entry || now >= entry.resetAt) {
    loginFailMap.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS })
  } else {
    entry.count++
  }
}

/** Clear failures on successful login. */
export function loginClearFailures(ip: string): void {
  loginFailMap.delete(ip)
}
