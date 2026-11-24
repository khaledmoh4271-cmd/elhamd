/**
 * تحويل السعر من القروش إلى نص مقروء بالجنيه المصري
 * مثال: 2500 → "25.00 جنيه"
 */
export function formatPrice(piasters: number): string {
  const egp = piasters / 100
  return `${egp.toFixed(2)} جنيه`
}
