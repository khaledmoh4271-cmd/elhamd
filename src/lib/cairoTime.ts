/**
 * Africa/Cairo timezone boundary helpers.
 *
 * Computes UTC instants for Cairo wall-clock boundaries (start of day /
 * start of month) without depending on the server's local timezone.
 */

const CAIRO_TZ = 'Africa/Cairo'

/** Offset (minutes) of Africa/Cairo at the given UTC timestamp. */
function cairoOffsetMinutes(t: number): number {
  const [h, m] = new Intl.DateTimeFormat('en-GB', {
    timeZone: CAIRO_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(t)
    .split(':')
    .map(Number)
  const utcMinutes = Math.floor(t / 60000) % 1440
  let diff = h * 60 + m - utcMinutes
  if (diff < -720) diff += 1440
  if (diff > 720) diff -= 1440
  return diff
}

/** Cairo wall-clock date parts (y, m, d) for the given instant. */
function cairoDateParts(now: Date): [number, number, number] {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', {
    timeZone: CAIRO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(now)
    .split('-')
    .map(Number)
  return [y, m, d]
}

/** 'YYYY-MM-DD' for the Cairo wall-clock date of the given instant. */
export function cairoDayKey(date: Date): string {
  const [y, m, d] = cairoDateParts(date)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${y}-${pad(m)}-${pad(d)}`
}

/** UTC instant of 00:00 Cairo-time today. */
export function startOfCairoDay(now = new Date()): Date {
  const [y, m, d] = cairoDateParts(now)
  const utcMidnight = Date.UTC(y, m - 1, d)
  return new Date(utcMidnight - cairoOffsetMinutes(utcMidnight) * 60000)
}

/** UTC instant of 00:00 Cairo-time on the 1st of the given month (month 1-12). */
export function cairoMonthStart(year: number, month: number): Date {
  const utcMidnight = Date.UTC(year, month - 1, 1)
  return new Date(utcMidnight - cairoOffsetMinutes(utcMidnight) * 60000)
}

/** UTC instant of 00:00 Cairo-time on the 1st of the current month. */
export function startOfCairoMonth(now = new Date()): Date {
  const [y, m] = cairoDateParts(now)
  return cairoMonthStart(y, m)
}
