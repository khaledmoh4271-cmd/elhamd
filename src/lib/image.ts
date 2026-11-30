/**
 * Maps a stored Product.imagePath to a public URL on Supabase Storage.
 *
 * imagePath is "uploads/<file>" (written by saveUpload) or a bare "<file>".
 * Full http(s) URLs are returned unchanged.
 */
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://xnorfmdnttvileeydjaw.supabase.co'

export function getImageUrl(imagePath?: string | null): string | undefined {
  if (!imagePath) return undefined
  if (/^https?:\/\//.test(imagePath)) return imagePath

  let p = imagePath.replace(/^\/+/, '')
  p = p.replace(/^uploads\/+/, '')
  if (!p) return undefined
  return `${SUPABASE_URL}/storage/v1/object/public/uploads/${p}`
}