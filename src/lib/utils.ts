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
