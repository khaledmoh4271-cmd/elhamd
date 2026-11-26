/**
 * Shared helpers for the admin product API routes.
 * Keeps POST /api/admin/products and PUT /api/admin/products/[id] DRY by
 * centralising the admin guard, multipart form parsing, field/slug/image
 * validation and the image-upload orchestration.
 *
 * Server-only — imports the DB, the auth helpers and the upload helper.
 */
import 'server-only'
import { NextResponse } from 'next/server'
import { saveUpload, deleteUpload } from './upload'
import { prisma } from './prisma'
import { strings } from './strings'
import {
  parsePriceInput,
  validateProductFields,
  isValidSlug,
  generateUniqueSlugFromName,
} from './productValidation'

// Shared admin guard + id helper — see ./adminApi (re-exported for callers that
// already import everything from this module).
export { guardAdmin, badIdResponse } from './adminApi'

// ── Parsed multipart form ───────────────────────────────────────────────────────

export interface ParsedProductForm {
  name: string
  slug: string
  description: string
  price: string
  oldPrice: string
  categoryId: string
  isAvailable: boolean
  isFeatured: boolean
  imageFile: File | null
  removeImage: boolean
}

/** Extracts the shared product fields from a multipart FormData body. */
export function parseProductForm(formData: FormData): ParsedProductForm {
  const field = (k: string): string => (formData.get(k) as string | null) ?? ''
  const imageEntry = formData.get('image')
  return {
    name: field('name'),
    slug: field('slug'),
    description: field('description'),
    price: field('price'),
    oldPrice: field('oldPrice'),
    categoryId: field('categoryId'),
    isAvailable: formData.get('isAvailable') === 'true',
    isFeatured: formData.get('isFeatured') === 'true',
    imageFile: imageEntry instanceof File ? imageEntry : null,
    removeImage: formData.get('removeImage') === 'true',
  }
}

// ── Slug resolution ─────────────────────────────────────────────────────────────

export interface SlugResolution {
  slug: string
  error?: string
}

/**
 * Resolves the final slug for a product form:
 *  - blank slug + existingSlug (update) → keep the existing slug
 *  - blank slug + no existingSlug (create) → derive from the name, falling
 *    back to a random unique slug when the name has no latin chars (Arabic)
 *  - provided slug → validate the format; if it differs from the existing
 *    slug, ensure it is not already taken
 */
export async function resolveSlug(
  rawSlug: string,
  name: string,
  existingSlug: string | null,
): Promise<SlugResolution> {
  const trimmed = rawSlug.trim().toLowerCase()

  if (trimmed === '') {
    if (existingSlug) return { slug: existingSlug }
    return { slug: await generateUniqueSlugFromName(name) }
  }

  if (!isValidSlug(trimmed)) {
    return { slug: '', error: strings.adminErrSlugInvalid }
  }

  if (existingSlug && trimmed === existingSlug) {
    return { slug: trimmed }
  }

  const taken = await prisma.product.findUnique({ where: { slug: trimmed } })
  if (taken) return { slug: '', error: strings.adminErrSlugTaken }

  return { slug: trimmed }
}

// ── Full field validation ──────────────────────────────────────────────────────

export interface ValidatedProduct {
  errors: Record<string, string>
  name: string
  description: string
  piasters: number
  oldPricePiasters: number | null
  categoryId: number
  slug: string
  isAvailable: boolean
  isFeatured: boolean
}

/**
 * Validates the parsed product form (name, description, price, categoryId,
 * slug). Returns an `errors` map plus the parsed values. The parsed values are
 * only meaningful when `errors` is empty — the caller should bail out first.
 *
 * `ctx.existingSlug` is the current slug for an update (lets a blank slug keep
 * the existing value); omit it for create.
 */
export async function validateProductForm(
  f: ParsedProductForm,
  ctx: { existingSlug?: string | null },
): Promise<ValidatedProduct> {
  // name + description + price-required come from the shared helper
  const errors: Record<string, string> = validateProductFields({
    rawName: f.name,
    rawDescription: f.description,
    rawPrice: f.price,
  })

  // Price value: only set the "invalid" error when the required error wasn't.
  let piasters = 0
  const priceResult = parsePriceInput(f.price)
  if (priceResult.ok) {
    piasters = priceResult.piasters
  } else if (!errors.price) {
    errors.price = strings.adminErrPriceInvalid
  }

  // Old price (optional): blank → null (clear discount).
  // Non-blank → parse + must be strictly greater than current price.
  let oldPricePiasters: number | null = null
  const rawOldPrice = f.oldPrice.trim()
  if (rawOldPrice !== '') {
    const oldPriceResult = parsePriceInput(rawOldPrice)
    if (!oldPriceResult.ok || oldPriceResult.piasters <= piasters) {
      errors.oldPrice = strings.adminErrOldPriceInvalid
    } else {
      oldPricePiasters = oldPriceResult.piasters
    }
  }

  // Category: must be a positive int that exists in the DB.
  let categoryId = 0
  const parsedCat = parseInt(f.categoryId, 10)
  if (isNaN(parsedCat) || parsedCat < 1) {
    errors.categoryId = strings.adminErrCategoryRequired
  } else {
    categoryId = parsedCat
    const exists = await prisma.category.findUnique({ where: { id: parsedCat } })
    if (!exists) errors.categoryId = strings.adminErrCategoryNotFound
  }

  // Slug
  const slugRes = await resolveSlug(f.slug, f.name.trim(), ctx.existingSlug ?? null)
  const slug = slugRes.slug
  if (slugRes.error) errors.slug = slugRes.error

  return {
    errors,
    name: f.name.trim(),
    description: f.description.trim(),
    piasters,
    oldPricePiasters,
    categoryId,
    slug,
    isAvailable: f.isAvailable,
    isFeatured: f.isFeatured,
  }
}

// ── Image handling ─────────────────────────────────────────────────────────────

export type ImageOutcome =
  | { ok: true; imagePath: string }
  | { ok: false; response: NextResponse }

/**
 * Processes the image portion of a product form:
 *  - removeImage set → delete the previous image (if any) and clear the path
 *  - new file provided → save it (magic-byte + size validated), replacing the
 *    previous image
 *  - neither → keep the previous path
 *
 * `previousPath` is the currently stored imagePath ('' for create).
 * On failure returns a 400 response with `{ errors: { image } }`.
 */
export async function handleProductImage(
  imageFile: File | null,
  removeImage: boolean,
  previousPath: string,
): Promise<ImageOutcome> {
  if (removeImage) {
    if (previousPath) deleteUpload(previousPath)
    return { ok: true, imagePath: '' }
  }

  if (imageFile && imageFile.size > 0) {
    const uploadResult = await saveUpload(imageFile)
    if (!uploadResult.ok) {
      const errMsg =
        uploadResult.error === 'too-large'
          ? strings.adminErrImageSize
          : uploadResult.error === 'traversal'
            ? strings.adminErrImageTraversal
            : strings.adminErrImageType
      return {
        ok: false,
        response: NextResponse.json({ errors: { image: errMsg } }, { status: 400 }),
      }
    }
    if (previousPath) deleteUpload(previousPath)
    return { ok: true, imagePath: uploadResult.relativePath }
  }

  return { ok: true, imagePath: previousPath }
}
