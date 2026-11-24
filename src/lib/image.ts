/**
 * Returns the URL to serve a product image.
 *
 * imagePath is whatever is stored in Product.imagePath. saveUpload() writes
 * "uploads/<file>" while older/bare values may just be "<file>"; both must map
 * to the same served URL. The /api/uploads/[...path] route treats the URL path
 * as relative to the uploads directory, so the result must contain exactly
 * one "uploads" segment. We normalise by stripping any leading slashes and at
 * most one leading "uploads/" segment, tolerating both stored shapes.
 */
export function getImageUrl(imagePath: string | null | undefined): string | undefined {
  if (!imagePath) return undefined
  let p = imagePath.replace(/^\/+/, '') // drop leading slashes
  p = p.replace(/^uploads\/+/, '') // drop one leading "uploads/" segment
  if (!p) return undefined
  return `/api/uploads/${p}`
}
