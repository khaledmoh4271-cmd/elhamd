import { formatPrice } from './utils'

export interface WhatsAppOrderLine {
  productName: string
  unitPrice: number   // piasters
  quantity: number
}

export interface WhatsAppOrderData {
  publicCode: string
  customerName: string
  phone: string
  address: string
  notes?: string
  total: number       // piasters
  items: WhatsAppOrderLine[]
}

const MAX_MSG_CHARS = 1800 // well under wa.me limit of ~4096 encoded chars

/**
 * Builds a pre-filled WhatsApp message for an order.
 * Caps at MAX_MSG_CHARS; if items overflow the budget, the tail is summarised.
 */
export function buildOrderWhatsAppMessage(order: WhatsAppOrderData): string {
  const lines: string[] = []

  lines.push(`السلام عليكم 🌿`)
  lines.push(`لدي طلب جديد من محل الحمد`)
  lines.push(`رقم الطلب: ${order.publicCode}`)
  lines.push(``)
  lines.push(`📦 المنتجات:`)

  const itemLines: string[] = []
  for (const item of order.items) {
    const lineTotal = formatPrice(item.unitPrice * item.quantity)
    itemLines.push(`• ${item.productName} × ${item.quantity} — ${lineTotal}`)
  }

  lines.push(``)
  lines.push(`💰 الإجمالي: ${formatPrice(order.total)}`)
  lines.push(``)
  lines.push(`👤 الاسم: ${order.customerName}`)
  lines.push(`📞 الهاتف: ${order.phone}`)
  lines.push(`📍 العنوان: ${order.address}`)
  if (order.notes && order.notes.trim()) {
    lines.push(`📝 ملاحظات: ${order.notes.trim()}`)
  }

  // Build base message without item lines to measure remaining budget
  const base = lines.join('\n')
  const baseBudget = MAX_MSG_CHARS - base.length - 2 // 2 for the \n before items

  // Fit as many item lines as possible
  const fittedItems: string[] = []
  let budget = baseBudget
  for (let i = 0; i < itemLines.length; i++) {
    const line = itemLines[i]
    const needed = line.length + 1 // +1 for \n
    if (budget - needed < (itemLines.length - i > 1 ? 30 : 0)) {
      // Remaining items don't fit; add a summary line
      const remaining = itemLines.length - i
      fittedItems.push(`• (و ${remaining} منتج آخر…)`)
      break
    }
    fittedItems.push(line)
    budget -= needed
  }

  // Insert item lines after the "📦 المنتجات:" marker
  const insertIdx = lines.indexOf(`📦 المنتجات:`) + 1
  lines.splice(insertIdx, 0, ...fittedItems)

  return lines.join('\n')
}

/**
 * Returns a wa.me URL with the order message pre-filled.
 */
export function buildOrderWhatsAppUrl(waNumber: string, order: WhatsAppOrderData): string {
  const message = buildOrderWhatsAppMessage(order)
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`
}
