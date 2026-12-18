import { useState } from 'react'
import { PAY, PAYMENT_METHODS } from '../lib/payment.js'
import { fmtNum, fmtMoney, toNum } from '../lib/format.js'
import ItemAvatar from './ItemAvatar.jsx'
import CustomerInput from './CustomerInput.jsx'
import QtyControl from './QtyControl.jsx'
import Sheet from './Sheet.jsx'

/**
 * Whole-order checkout sheet: review selected items + quantities, pick payment method
 * (POS / cash / card-to-card / credit with optional partial payment), and confirm.
 */
export default function OrderCheckout({ lines, total, isManager, onUpdateQty, onConfirm, onClose }) {
  const [paymentMethod, setPaymentMethod] = useState(PAY.POS)
  const [customer, setCustomer] = useState('')
  const [paidText, setPaidText] = useState('')
  const [note, setNote] = useState('')

  const profit = isManager
    ? lines.reduce((sum, { item, quantity }) => sum + quantity * (item.price - item.cost), 0)
    : 0
  const isCredit = paymentMethod === PAY.CREDIT
  const paid = isCredit ? Math.min(total, Math.max(0, toNum(paidText))) : total
  const owed = Math.max(0, total - paid)
  const needsCustomer = isCredit && owed > 0 && !customer.trim()

  const handleQty = (id, nextQty) => {
    onUpdateQty(id, nextQty)
    if (nextQty <= 0 && lines.length === 1) onClose()
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!lines.length || needsCustomer) return
    onConfirm({ paymentMethod, customer, note, ...(isCredit && { paid }) })
    onClose()
  }

  return (
    <Sheet title="تایید سفارش" onClose={onClose} onSubmit={handleSubmit}>
      <div className="order-lines">
        {lines.map(({ item, quantity }) => (
          <div key={item.id} className="order-line">
            <ItemAvatar title={item.title} icon={item.icon} className="small" />
            <div className="order-line-info">
              <b dir="auto">{item.title}</b>
              <small>{fmtMoney(item.price)}</small>
            </div>
            <QtyControl value={quantity} onChange={(q) => handleQty(item.id, q)} />
            <b className="order-line-sum">{fmtMoney(quantity * item.price)}</b>
          </div>
        ))}
      </div>

      <div className="field">
        <span>نحوه پرداخت</span>
        <div className="pay-grid" role="radiogroup" aria-label="نحوه پرداخت">
          {PAYMENT_METHODS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={paymentMethod === key}
              className={`pay-opt ${paymentMethod === key ? 'active' : ''}`}
              onClick={() => setPaymentMethod(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {isCredit && (
        <label className="field">
          <span>مبلغ پرداخت‌شده الان (تومان — اختیاری)</span>
          <input
            inputMode="decimal"
            placeholder="۰"
            value={paidText}
            onChange={(e) => setPaidText(e.target.value)}
          />
        </label>
      )}

      <div className="field">
        <span>{isCredit && owed > 0 ? 'مشتری (الزامی برای نسیه)' : 'مشتری (اختیاری)'}</span>
        <CustomerInput value={customer} onChange={setCustomer} />
      </div>

      <label className="field">
        <span>یادداشت (اختیاری)</span>
        <input dir="auto" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>

      <div className="total">
        <span>جمع مبلغ کلی</span>
        <b>
          {fmtMoney(total)}
          {isManager && (
            <small className={profit < 0 ? 'bad' : 'good'}> (سود {fmtNum(profit)})</small>
          )}
        </b>
      </div>

      {isCredit && owed > 0 && (
        <p className={needsCustomer ? 'warn' : 'muted'}>
          {needsCustomer
            ? 'برای ثبت نسیه، نام مشتری را وارد کنید.'
            : `${fmtMoney(owed)} به‌عنوان نسیه «${customer.trim()}» ثبت می‌شود.`}
        </p>
      )}

      <button className="btn primary" disabled={!lines.length || needsCustomer}>تایید و ثبت سفارش</button>
    </Sheet>
  )
}
