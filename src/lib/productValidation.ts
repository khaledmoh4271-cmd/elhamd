/**
 * Shared product field validation and helpers — server-only.
 */
import 'server-only'
import crypto from 'node:crypto'
import { prisma } from './prisma'
import { strings } from './strings'

// ── Price ──────────────────────────────────────────────────────────────────────

export type PriceResult = { ok: true; piasters: number } | { ok: false }

/**
 * Parses a decimal EGP string to integer piasters with no floating-point math.
 * Accepts up to 2 decimal places; valid range 0.01–100000.00 EGP (1–10,000,000 piasters).
 */
export function parsePriceInput(raw: string): PriceResult {
  const s = raw.trim()
  if (!s) return { ok: false }
  // Only digits with an optional dot and up to 2 decimal places
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return { ok: false }

  const dot = s.indexOf('.')
  let piasters: number
  if (dot === -1) {
    piasters = parseInt(s, 10) * 100
  } else {
    const intPart = s.slice(0, dot)
    const fracPart = s.slice(dot + 1).padEnd(2, '0')
    piasters = parseInt(intPart, 10) * 100 + parseInt(fracPart, 10)
  }

  if (piasters < 1 || piasters > 10_000_000) return { ok: false }
  return { ok: true, piasters }
}

// ── Slug ───────────────────────────────────────────────────────────────────────

export async function generateSlug(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const slug = `product-${crypto.randomBytes(4).toString('hex')}`
    const existing = await prisma.product.findUnique({ where: { slug } })
    if (!existing) return slug
  }
  throw new Error('Could not generate unique slug')
}

const SLUG_RE = /^[a-z0-9-]{3,80}$/

/** Matches the same slug shape enforced by the admin forms/API. */
export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug)
}

/**
 * Builds a latin-friendly slug from a product name by keeping only [a-z0-9]
 * and separating runs of other characters with a single hyphen.
 * Returns '' when the name contains no latin characters (e.g. an Arabic name),
 * so callers can fall back to a random unique slug.
 */
export function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Generates a unique slug derived from a product name. For non-latin (Arabic)
 * names the derived slug is empty, so it falls back to a random unique slug.
 * Used by the create flow when the admin leaves the slug field blank.
 */
export async function generateUniqueSlugFromName(name: string): Promise<string> {
  const base = slugifyName(name)
  if (base.length >= 3) {
    for (let i = 0; i < 20; i++) {
      const candidate = i === 0 ? base : `${base}-${i + 1}`
      if (candidate.length > 80) break
      const existing = await prisma.product.findUnique({ where: { slug: candidate } })
      if (!existing) return candidate
    }
  }
  return generateSlug()
}

// ── Field validation ───────────────────────────────────────────────────────────

interface RawFields { rawName: string; rawDescription: string; rawPrice: string }

export function validateProductFields(f: RawFields): Record<string, string> {
  const errors: Record<string, string> = {}

  const name = f.rawName.trim()
  if (!name) errors.name = strings.adminErrNameRequired
  else if (name.length < 2 || name.length > 120) errors.name = strings.adminErrNameLength

  if (f.rawDescription.trim().length > 2000) errors.description = strings.adminErrDescLength

  if (!f.rawPrice.trim()) errors.price = strings.adminErrPriceRequired

  return errors
}
