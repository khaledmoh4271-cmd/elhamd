/**
 * PUT /api/admin/site — update the single-row site settings.
 *
 * JSON body: { name, phone, whatsapp, whatsappDisplay, address, workingHours }
 *
 * Uses the same guardAdmin (isAdmin + checkOrigin) pattern as the other
 * admin routes. Validates every field server-side, then upserts the row
 * id = 1 and revalidates the affected paths.
 */
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { guardAdmin } from '@/lib/adminApi'
import { prisma } from '@/lib/prisma'
import { strings } from '@/lib/strings'

// ── Validation ─────────────────────────────────────────────────────────────────

// Egyptian mobile: 11 digits starting with 01
const PHONE_RE = /^01\d{9}$/
// International WhatsApp number, no leading + (wa.me format): 6–15 digits,
// first digit 1–9
const WHATSAPP_RE = /^[1-9]\d{5,14}$/
// Display number: digits, spaces, dashes, parentheses, up to 20 chars
const WHATSAPP_DISPLAY_RE = /^[0-9 ()-]{7,20}$/

interface ValidatedSiteSettings {
  errors: Record<string, string>
  name: string
  phone: string
  whatsapp: string
  whatsappDisplay: string
  address: string
  workingHours: string
}

function validateSiteSettings(
  raw: Record<string, unknown>,
): ValidatedSiteSettings {
  const errors: Record<string, string> = {}

  const get = (k: string): string =>
    typeof raw[k] === 'string' ? (raw[k] as string).trim() : ''

  const name = get('name')
  const phone = get('phone')
  const whatsapp = get('whatsapp')
  const whatsappDisplay = get('whatsappDisplay')
  const address = get('address')
  const workingHours = get('workingHours')

  if (!name) {
    errors.name = strings.adminErrSiteNameRequired
  } else if (name.length < 2 || name.length > 80) {
    errors.name = strings.adminErrSiteNameLength
  }

  if (!phone) {
    errors.phone = strings.adminErrSitePhoneRequired
  } else if (!PHONE_RE.test(phone)) {
    errors.phone = strings.adminErrSitePhoneInvalid
  }

  if (!whatsapp) {
    errors.whatsapp = strings.adminErrSiteWhatsappRequired
  } else if (!WHATSAPP_RE.test(whatsapp)) {
    errors.whatsapp = strings.adminErrSiteWhatsappInvalid
  }

  if (!whatsappDisplay) {
    errors.whatsappDisplay = strings.adminErrSiteWhatsappDisplayRequired
  } else if (whatsappDisplay.length < 7 || whatsappDisplay.length > 20 || !WHATSAPP_DISPLAY_RE.test(whatsappDisplay)) {
    errors.whatsappDisplay = strings.adminErrSiteWhatsappDisplayLength
  }

  if (!address) {
    errors.address = strings.adminErrSiteAddressRequired
  } else if (address.length < 5 || address.length > 300) {
    errors.address = strings.adminErrSiteAddressLength
  }

  if (!workingHours) {
    errors.workingHours = strings.adminErrSiteWorkingHoursRequired
  } else if (workingHours.length > 100) {
    errors.workingHours = strings.adminErrSiteWorkingHoursLength
  }

  return {
    errors,
    name,
    phone,
    whatsapp,
    whatsappDisplay,
    address,
    workingHours,
  }
}

// ── PUT handler ────────────────────────────────────────────────────────────────

export async function PUT(req: NextRequest): Promise<NextResponse> {
  const blocked = await guardAdmin(req)
  if (blocked) return blocked

  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: strings.adminErrServer }, { status: 400 })
  }

  const v = validateSiteSettings(body)
  if (Object.keys(v.errors).length > 0) {
    return NextResponse.json({ errors: v.errors }, { status: 400 })
  }

  try {
    await prisma.siteSettings.upsert({
      where: { id: 1 },
      update: {
        name: v.name,
        phone: v.phone,
        whatsapp: v.whatsapp,
        whatsappDisplay: v.whatsappDisplay,
        address: v.address,
        workingHours: v.workingHours,
      },
      create: {
        id: 1,
        name: v.name,
        phone: v.phone,
        whatsapp: v.whatsapp,
        whatsappDisplay: v.whatsappDisplay,
        address: v.address,
        workingHours: v.workingHours,
      },
    })

    // Revalidate the paths that render these settings.
    revalidatePath('/', 'layout')

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[PUT /api/admin/site]', err)
    return NextResponse.json({ error: strings.adminErrServer }, { status: 500 })
  }
}

export const runtime = 'nodejs'
