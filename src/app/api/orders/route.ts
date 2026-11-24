import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { prisma } from '@/lib/prisma'
import { strings } from '@/lib/strings'

// ── Rate limiting (in-memory) ──────────────────────────────────────────────────

const RATE_WINDOW_MS = 10 * 60 * 1000 // 10 minutes
const RATE_MAX = 5

interface RateEntry {
  count: number
  resetAt: number
}

const rateMap = new Map<string, RateEntry>()

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) {
    const first = fwd.split(',')[0].trim()
    // Basic sanity: only accept printable ASCII, max 45 chars (IPv6)
    if (first.length <= 45 && /^[\x21-\x7e]+$/.test(first)) return first
  }
  return 'unknown'
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const entry = rateMap.get(ip)
  if (!entry || now >= entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS })
    return true // allowed
  }
  if (entry.count >= RATE_MAX) return false
  entry.count++
  return true
}

// ── publicCode generation ──────────────────────────────────────────────────────

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
const CODE_LEN = 10

function generateCode(): string {
  const bytes = crypto.randomBytes(CODE_LEN)
  return Array.from(bytes)
    .map((b) => CODE_CHARS[b % CODE_CHARS.length])
    .join('')
}

async function generateUniqueCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = generateCode()
    const existing = await prisma.order.findUnique({ where: { publicCode: code } })
    if (!existing) return code
  }
  throw new Error('Failed to generate unique order code')
}

// ── Phone validation ───────────────────────────────────────────────────────────

function normalizeArabicDigits(s: string): string {
  return s.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
}

// Egyptian mobile: 01[0125] + 8 digits
const EGYPT_PHONE_RE = /^01[0125]\d{8}$/

function validatePhone(raw: string): { ok: true; normalized: string } | { ok: false } {
  const latin = normalizeArabicDigits(raw.trim().replace(/\s+/g, ''))
  if (EGYPT_PHONE_RE.test(latin)) return { ok: true, normalized: latin }
  return { ok: false }
}

// ── Validation helpers ─────────────────────────────────────────────────────────

function isString(v: unknown): v is string {
  return typeof v === 'string'
}

interface OrderItem {
  productId: number
  quantity: number
}

function validateItems(raw: unknown): { ok: true; items: OrderItem[] } | { ok: false; error: string } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { ok: false, error: strings.errItemsRequired }
  }
  if (raw.length > 30) {
    return { ok: false, error: strings.errItemsMax }
  }

  const items: OrderItem[] = []
  for (const item of raw) {
    if (
      !item ||
      typeof item !== 'object' ||
      !Number.isInteger((item as Record<string, unknown>).productId) ||
      !Number.isInteger((item as Record<string, unknown>).quantity)
    ) {
      return { ok: false, error: strings.errItemsInvalid }
    }
    const { productId, quantity } = item as { productId: number; quantity: number }
    if (productId <= 0) return { ok: false, error: strings.errItemsInvalid }
    if (quantity < 1 || quantity > 20) return { ok: false, error: strings.errQuantityInvalid }
    items.push({ productId, quantity })
  }

  // Merge duplicate productIds
  const merged = new Map<number, number>()
  for (const { productId, quantity } of items) {
    merged.set(productId, Math.min(20, (merged.get(productId) ?? 0) + quantity))
  }
  return { ok: true, items: Array.from(merged.entries()).map(([productId, quantity]) => ({ productId, quantity })) }
}

// ── POST handler ───────────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse> {
  const ip = getClientIp(req)

  // Parse body
  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: strings.errItemsInvalid }, { status: 400 })
  }

  // ── Honeypot ────────────────────────────────────────────────────────────────
  // If the hidden `website` field is filled, silently fake a success
  if (isString(body.website) && body.website.trim().length > 0) {
    return NextResponse.json({ publicCode: generateCode() }, { status: 201 })
  }

  // ── Rate limit ──────────────────────────────────────────────────────────────
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: strings.errRateLimit }, { status: 429 })
  }

  // ── Field validation ────────────────────────────────────────────────────────
  const errors: Record<string, string> = {}

  // customerName
  if (!isString(body.customerName) || body.customerName.trim().length === 0) {
    errors.customerName = strings.errCustomerNameRequired
  } else {
    const name = body.customerName.trim()
    if (name.length < 2 || name.length > 80) {
      errors.customerName = strings.errCustomerNameLength
    }
  }

  // phone
  let normalizedPhone = ''
  if (!isString(body.phone) || body.phone.trim().length === 0) {
    errors.phone = strings.errPhoneRequired
  } else {
    const phoneResult = validatePhone(body.phone)
    if (!phoneResult.ok) {
      errors.phone = strings.errPhoneInvalid
    } else {
      normalizedPhone = phoneResult.normalized
    }
  }

  // address
  if (!isString(body.address) || body.address.trim().length === 0) {
    errors.address = strings.errAddressRequired
  } else {
    const addr = body.address.trim()
    if (addr.length < 8 || addr.length > 300) {
      errors.address = strings.errAddressLength
    }
  }

  // notes (optional)
  if (body.notes !== undefined && body.notes !== null) {
    if (!isString(body.notes)) {
      errors.notes = strings.errNotesLength
    } else if (body.notes.trim().length > 500) {
      errors.notes = strings.errNotesLength
    }
  }

  // items
  const itemsResult = validateItems(body.items)
  if (!itemsResult.ok) {
    errors.items = itemsResult.error
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ errors }, { status: 400 })
  }

  // ── Load products from DB (server-authoritative prices) ─────────────────────
  const { items } = itemsResult as { ok: true; items: OrderItem[] }
  const productIds = items.map((i) => i.productId)

  const dbProducts = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, price: true, isAvailable: true },
  })

  const productMap = new Map(dbProducts.map((p) => [p.id, p]))

  // Validate each item against DB
  const itemErrors: string[] = []
  for (const item of items) {
    const p = productMap.get(item.productId)
    if (!p) {
      itemErrors.push(strings.errProductUnknown(item.productId))
    } else if (!p.isAvailable) {
      itemErrors.push(strings.errProductUnavailable(p.name))
    }
  }

  if (itemErrors.length > 0) {
    return NextResponse.json({ errors: { items: itemErrors.join(' | ') } }, { status: 400 })
  }

  // ── Compute total ────────────────────────────────────────────────────────────
  let total = 0
  for (const item of items) {
    const p = productMap.get(item.productId)!
    total += p.price * item.quantity
  }

  // ── Create order in a transaction ───────────────────────────────────────────
  const customerName = (body.customerName as string).trim()
  const address = (body.address as string).trim()
  const notes = isString(body.notes) ? body.notes.trim() : ''

  try {
    const publicCode = await generateUniqueCode()

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          publicCode,
          customerName,
          phone: normalizedPhone,
          address,
          notes,
          total,
          status: 'NEW',
        },
      })

      await tx.orderItem.createMany({
        data: items.map((item) => {
          const p = productMap.get(item.productId)!
          return {
            orderId: order.id,
            productId: item.productId,
            productName: p.name,
            unitPrice: p.price,
            quantity: item.quantity,
          }
        }),
      })

      return order
    })

    return NextResponse.json({ publicCode }, { status: 201 })
  } catch (err) {
    // Log server-side but never expose details to client
    console.error('[POST /api/orders] transaction error:', err)
    return NextResponse.json({ error: strings.errServerError }, { status: 500 })
  }
}
