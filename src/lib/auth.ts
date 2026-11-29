/**
 * Authentication helpers for the admin area.
 * No third-party auth library — pure node:crypto + Web platform.
 *
 * Password storage: scrypt with a random 16-byte salt.
 * Stored format: "hexSalt$hexHash" (both hex-encoded, 32 + 1 + 128 chars).
 *
 * Session tokens embed a `pv` (passwordVersion) field. After a password
 * change, the version in the DB is incremented, which immediately invalidates
 * all previously issued tokens.
 */
import 'server-only'
import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { NextRequest } from 'next/server'
import { prisma } from './prisma'

// ── scrypt parameters ──────────────────────────────────────────────────────────

const SCRYPT_KEYLEN = 64        // 64-byte output → 128 hex chars
const SCRYPT_N      = 16384
const SCRYPT_R      = 8
const SCRYPT_P      = 1

function scryptAsync(
  password: string,
  salt: Buffer,
  keylen: number,
  options: crypto.ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    crypto.scrypt(password, salt, keylen, options, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  )
}

// ── Password hashing / verification ───────────────────────────────────────────

/**
 * Hashes a plain password with scrypt + random salt.
 * Returns "hexSalt$hexHash" — safe to store in the DB.
 * Never call this with a value you intend to log.
 */
export async function hashPassword(plain: string): Promise<string> {
  const salt = crypto.randomBytes(16)
  const hash = await scryptAsync(plain, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P,
  })
  return `${salt.toString('hex')}$${hash.toString('hex')}`
}

/**
 * Verifies a plain password against a stored "hexSalt$hexHash" string.
 * Uses timingSafeEqual to prevent timing attacks.
 */
export async function verifyPassword(plain: string, stored: string): Promise<boolean> {
  const dollar = stored.indexOf('$')
  if (dollar < 1) return false
  const salt = Buffer.from(stored.slice(0, dollar), 'hex')
  const expectedHash = Buffer.from(stored.slice(dollar + 1), 'hex')
  if (expectedHash.length !== SCRYPT_KEYLEN) return false
  try {
    const actualHash = await scryptAsync(plain, salt, SCRYPT_KEYLEN, {
      N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P,
    })
    return crypto.timingSafeEqual(actualHash, expectedHash)
  } catch {
    return false
  }
}

// ── Config validation ──────────────────────────────────────────────────────────

const KNOWN_WEAK_PASSWORDS = ['admin123dev', 'your_strong_password_here']

export type ConfigStatus = 'ok' | 'weak-password' | 'weak-secret'

/**
 * Returns 'ok' when:
 *   - A DB credential exists (overrides .env password checks entirely), or
 *   - SESSION_SECRET and ADMIN_PASSWORD both pass the strength checks.
 *
 * Always checks SESSION_SECRET regardless — a weak secret is always a problem.
 */
export async function getConfigStatus(): Promise<ConfigStatus> {
  const secret = process.env.SESSION_SECRET ?? ''
  if (
    secret.length < 32 ||
    secret === 'your_session_secret_at_least_32_characters_long'
  ) {
    return 'weak-secret'
  }

  // If a DB credential exists, .env password strength is irrelevant.
  const dbCred = await prisma.adminCredential.findUnique({ where: { id: 1 } })
  if (dbCred) return 'ok'

  const pw = process.env.ADMIN_PASSWORD ?? ''
  if (pw.length < 12 || KNOWN_WEAK_PASSWORDS.includes(pw)) {
    return 'weak-password'
  }

  return 'ok'
}

// ── Password check (login) ─────────────────────────────────────────────────────

/**
 * Checks a password candidate against:
 *   1. The DB-stored scrypt hash (if a credential row exists), or
 *   2. The ADMIN_PASSWORD env var (plain SHA-256 timingSafeEqual, existing behaviour).
 */
export async function checkPasswordWithDb(candidate: string): Promise<boolean> {
  const dbCred = await prisma.adminCredential.findUnique({ where: { id: 1 } })
  if (dbCred) {
    return verifyPassword(candidate, dbCred.passwordHash)
  }
  // Fall back to .env — keep existing timing-safe behavior
  return checkPasswordEnv(candidate)
}

/** Checks the candidate against ADMIN_PASSWORD from .env (sync-safe, used internally). */
export function checkPasswordEnv(candidate: string): boolean {
  const pw = process.env.ADMIN_PASSWORD ?? ''
  const hashCandidate = crypto.createHash('sha256').update(candidate).digest()
  const hashStored    = crypto.createHash('sha256').update(pw).digest()
  return crypto.timingSafeEqual(hashCandidate, hashStored)
}

/** @deprecated use checkPasswordWithDb for new call sites */
export function checkPassword(candidate: string): boolean {
  return checkPasswordEnv(candidate)
}

export function checkUsername(candidate: string): boolean {
  const user = process.env.ADMIN_USERNAME ?? ''
  if (user.length < 3) return false
  const hashCandidate = crypto.createHash('sha256').update(candidate).digest()
  const hashStored    = crypto.createHash('sha256').update(user).digest()
  return crypto.timingSafeEqual(hashCandidate, hashStored)
}

// ── passwordVersion helper ─────────────────────────────────────────────────────

/**
 * Returns the current passwordVersion from the DB credential row,
 * or 0 when no DB credential exists (meaning .env password is in use).
 */
async function getCurrentPasswordVersion(): Promise<number> {
  const row = await prisma.adminCredential.findUnique({ where: { id: 1 } })
  return row?.passwordVersion ?? 0
}

// ── HMAC-SHA256 helpers ────────────────────────────────────────────────────────

const COOKIE_NAME        = 'admin_session'
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000 // 8 hours

function getSecret(): Buffer {
  const secret = process.env.SESSION_SECRET ?? ''
  return Buffer.from(secret, 'utf8')
}

function hmacSign(data: string): string {
  return crypto.createHmac('sha256', getSecret()).update(data).digest('base64url')
}

function timingSafeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a.padEnd(128), 'utf8')
  const bb = Buffer.from(b.padEnd(128), 'utf8')
  const lengthOk = a.length === b.length
  return crypto.timingSafeEqual(ba.slice(0, 128), bb.slice(0, 128)) && lengthOk
}

// Token format: base64url(payload).signature
// Payload: JSON { exp: number, pv: number }
function createToken(passwordVersion: number): string {
  const payload = JSON.stringify({
    exp: Date.now() + SESSION_DURATION_MS,
    pv: passwordVersion,
  })
  const encoded = Buffer.from(payload).toString('base64url')
  const sig = hmacSign(encoded)
  return `${encoded}.${sig}`
}

export type VerifyResult = { valid: true } | { valid: false; reason: string }

/**
 * Verifies a session token. Async because it checks passwordVersion against DB.
 * - Validates HMAC signature (timing-safe)
 * - Checks expiry
 * - If a DB credential exists, checks token's pv matches stored passwordVersion
 */
export async function verifyToken(token: string): Promise<VerifyResult> {
  const dot = token.lastIndexOf('.')
  if (dot < 1) return { valid: false, reason: 'malformed' }

  const encoded = token.slice(0, dot)
  const sig     = token.slice(dot + 1)

  const expectedSig = hmacSign(encoded)
  if (!timingSafeEqual(sig, expectedSig)) {
    return { valid: false, reason: 'bad-sig' }
  }

  let payload: { exp: number; pv?: number }
  try {
    payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as { exp: number; pv?: number }
  } catch {
    return { valid: false, reason: 'bad-payload' }
  }

  if (typeof payload.exp !== 'number' || Date.now() >= payload.exp) {
    return { valid: false, reason: 'expired' }
  }

  // If a DB credential exists, enforce passwordVersion check.
  const dbCred = await prisma.adminCredential.findUnique({ where: { id: 1 } })
  if (dbCred) {
    const tokenPv = typeof payload.pv === 'number' ? payload.pv : 0
    if (tokenPv !== dbCred.passwordVersion) {
      return { valid: false, reason: 'password-changed' }
    }
  }

  return { valid: true }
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
  const pv    = await getCurrentPasswordVersion()
  const token = createToken(pv)
  const jar   = await cookies()
  jar.set(COOKIE_NAME, token, cookieOptions())
}

/**
 * Issues a fresh session cookie that embeds the given passwordVersion.
 * Call this immediately after a password change so the current admin
 * stays logged in with the new version.
 */
export async function setSessionCookieWithVersion(pv: number): Promise<void> {
  const token = createToken(pv)
  const jar   = await cookies()
  jar.set(COOKIE_NAME, token, cookieOptions())
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies()
  jar.set(COOKIE_NAME, '', { ...cookieOptions(), maxAge: 0 })
}

// ── requireAdmin / isAdmin ─────────────────────────────────────────────────────

export async function requireAdmin(): Promise<void> {
  const jar    = await cookies()
  const token  = jar.get(COOKIE_NAME)?.value ?? ''
  const result = await verifyToken(token)
  if (!result.valid) {
    redirect('/admin/login')
  }
}

export async function isAdmin(): Promise<boolean> {
  const jar   = await cookies()
  const token = jar.get(COOKIE_NAME)?.value ?? ''
  return (await verifyToken(token)).valid
}

// ── Origin / Host CSRF check ───────────────────────────────────────────────────

export function checkOrigin(req: NextRequest): boolean {
  const host   = req.headers.get('host') ?? ''
  const origin = req.headers.get('origin')

  if (origin) {
    const originHost = origin.replace(/^https?:\/\//, '')
    return originHost === host
  }

  const referer = req.headers.get('referer') ?? ''
  if (referer) {
    try {
      const refHost = new URL(referer).host
      return refHost === host
    } catch {
      return false
    }
  }

  return false
}

// ── Login rate limiter (progressive lockout) ──────────────────────────────────
// First 2 wrong attempts are free. Lock escalates with each further failure:
// 3rd = 1 min, 4th = 5 min, 5th = 15 min, 6th+ = 1 hour.
// Failures are forgotten after 24h without a new failure, and cleared on
// successful login (loginClearFailures).

const LOGIN_FAIL_FORGET_MS = 24 * 60 * 60 * 1000

/** Lock duration (ms) for the given cumulative failure count. */
function loginLockMsForCount(count: number): number {
  if (count <= 2) return 0
  if (count === 3) return 60 * 1000
  if (count === 4) return 5 * 60 * 1000
  if (count === 5) return 15 * 60 * 1000
  return 60 * 60 * 1000
}

interface LoginEntry {
  count: number
  /** UTC ms timestamp until which the IP is locked (0 = not locked). */
  lockedUntil: number
  /** UTC ms timestamp of the last recorded failure. */
  lastFailAt: number
}

const loginFailMap = new Map<string, LoginEntry>()

/** Returns the live entry, or undefined when none exists or it expired. */
function getLiveLoginEntry(ip: string): LoginEntry | undefined {
  const entry = loginFailMap.get(ip)
  if (!entry) return undefined
  if (Date.now() - entry.lastFailAt > LOGIN_FAIL_FORGET_MS) {
    loginFailMap.delete(ip)
    return undefined
  }
  return entry
}

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) {
    const first = fwd.split(',')[0].trim()
    if (first.length <= 45 && /^[\x21-\x7e]+$/.test(first)) return first
  }
  return 'unknown'
}

export function loginRateLimitAllow(ip: string): boolean {
  const entry = getLiveLoginEntry(ip)
  if (!entry) return true
  return Date.now() >= entry.lockedUntil
}

/** Remaining lock seconds for the IP, or 0 when login is currently allowed. */
export function loginLockSecondsLeft(ip: string): number {
  const entry = getLiveLoginEntry(ip)
  if (!entry) return 0
  const left = Math.ceil((entry.lockedUntil - Date.now()) / 1000)
  return left > 0 ? left : 0
}

export function loginRecordFailure(ip: string): void {
  const now = Date.now()
  const entry = getLiveLoginEntry(ip)
  const count = (entry?.count ?? 0) + 1
  const lockMs = loginLockMsForCount(count)
  loginFailMap.set(ip, {
    count,
    lockedUntil: lockMs > 0 ? now + lockMs : 0,
    lastFailAt: now,
  })
}

export function loginClearFailures(ip: string): void {
  loginFailMap.delete(ip)
}

// ── Password-change rate limiter (separate map) ────────────────────────────────

const PW_CHANGE_WINDOW_MS    = 15 * 60 * 1000
const PW_CHANGE_MAX_FAILURES = 5

interface FailEntry {
  count: number
  resetAt: number
}

const pwChangeFailMap = new Map<string, FailEntry>()

export function pwChangeRateLimitAllow(ip: string): boolean {
  const now   = Date.now()
  const entry = pwChangeFailMap.get(ip)
  if (!entry || now >= entry.resetAt) return true
  return entry.count < PW_CHANGE_MAX_FAILURES
}

export function pwChangeRecordFailure(ip: string): void {
  const now   = Date.now()
  const entry = pwChangeFailMap.get(ip)
  if (!entry || now >= entry.resetAt) {
    pwChangeFailMap.set(ip, { count: 1, resetAt: now + PW_CHANGE_WINDOW_MS })
  } else {
    entry.count++
  }
}

export function pwChangeClearFailures(ip: string): void {
  pwChangeFailMap.delete(ip)
}
