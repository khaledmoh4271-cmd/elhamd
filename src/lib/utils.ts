/**
 * تحويل السعر من القروش إلى نص مقروء بالجنيه المصري
 * مثال: 2500 → "25.00 جنيه"
 */
export function formatPrice(piasters: number): string {
  const egp = piasters / 100
  return `${egp.toFixed(2)} جنيه`
}

/**
 * تنسيق التاريخ والوقت بصيغة DD/MM/YYYY HH:mm (أرقام لاتينية)
 */
export function formatDateTime(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

/**
 * Calculates the discount percentage from the old price to the current price.
 * Returns a whole number, e.g. 20 for a 20% discount.
 * Callers must ensure oldPrice > price > 0 before calling.
 */
export function calcDiscountPct(price: number, oldPrice: number): number {
  return Math.round((1 - price / oldPrice) * 100)
}
