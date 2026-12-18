import { PAY, PAYMENT_LABELS } from '../lib/payment.js'
import { fmtNum } from '../lib/format.js'

/**
 * Renders the payment method chip without duplicating the `نسیه` label when a debt chip is shown.
 */
export default function PaymentChip({ paymentMethod, revenue, paid }) {
  const owed = revenue - paid
  const hasDebt = owed > 0
  if (hasDebt) return <span className="chip bad">نسیه {fmtNum(owed)}</span>
  const label = PAYMENT_LABELS[paymentMethod]
  if (!label) return null
  return <span className={`chip ${paymentMethod === PAY.CREDIT ? 'bad' : ''}`}>{label}</span>
}
