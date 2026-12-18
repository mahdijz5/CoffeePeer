export const PAY = {
  POS: 'pos',
  CASH: 'cash',
  CARD: 'card',
  CREDIT: 'credit',
}

export const PAYMENT_METHODS = [
  [PAY.POS, 'کارتخوان'],
  [PAY.CASH, 'نقدی'],
  [PAY.CARD, 'کارت به کارت'],
  [PAY.CREDIT, 'نسیه'],
]

export const PAYMENT_LABELS = Object.fromEntries(PAYMENT_METHODS)

export const cartTotal = (lines) => lines.reduce((sum, l) => sum + l.quantity * l.item.price, 0)

/**
 * Allocate an order-level `paid` amount across line totals so the sum of unpaid parts
 * equals `max(0, total - paid)`. Lines are settled in order; later lines carry any remainder.
 */
export function allocatePaid(lineTotals, paidAmount) {
  let remaining = Math.max(0, Number(paidAmount) || 0)
  return lineTotals.map((total) => {
    const linePaid = Math.min(total, remaining)
    remaining -= linePaid
    return linePaid
  })
}

/**
 * Group sale rows that share an `orderId` into a single order object (newest first).
 * Legacy sales without `orderId` become single-line orders with `ids: [sale.id]`.
 */
export function groupSalesByOrder(sales) {
  const byOrder = new Map()
  const groups = []
  for (const s of [...sales].reverse()) {
    const key = s.orderId || s.id
    let g = byOrder.get(key)
    if (!g) {
      g = {
        key,
        orderId: s.orderId || '',
        ts: s.ts,
        paymentMethod: s.paymentMethod || '',
        customer: s.customer || '',
        note: s.note || '',
        ids: [],
        lines: [],
        revenue: 0,
        profit: 0,
        paid: 0,
        qty: 0,
      }
      byOrder.set(key, g)
      groups.push(g)
    }
    g.ids.push(s.id)
    g.lines.push(s)
    g.revenue += s.revenue
    g.profit += s.profit
    g.paid += s.paid
    g.qty += s.qty
    if (s.ts > g.ts) g.ts = s.ts
    if (!g.paymentMethod && s.paymentMethod) g.paymentMethod = s.paymentMethod
    if (!g.customer && s.customer) g.customer = s.customer
    if (!g.note && s.note) g.note = s.note
  }
  return groups
}
