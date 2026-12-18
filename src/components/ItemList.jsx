import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store/index.js'
import { EventStore } from '../services/eventStore.js'
import { resizeToDataUrl } from '../lib/image.js'
import { cartTotal } from '../lib/payment.js'
import { fmtNum, fmtMoney } from '../lib/format.js'
import ItemAvatar from './ItemAvatar.jsx'
import ItemForm from './ItemForm.jsx'
import QtyControl from './QtyControl.jsx'
import OrderCheckout from './OrderCheckout.jsx'

const UNDO_MS = 6000

export default function ItemList({ isManager = false, onAdd, onOrderActiveChange }) {
  const items = useStore((s) => s.items)
  const [editing, setEditing] = useState(null) // item being edited
  const [cart, setCart] = useState({}) // { [itemId]: quantity }
  const [checkingOut, setCheckingOut] = useState(false)
  const all = Object.values(items)
  const entries = all.filter((i) => !i.removed)
  const [undo, setUndo] = useState(null) // last order, offered for a few seconds: { ids, text }
  const undoTimer = useRef(0)
  useEffect(() => () => clearTimeout(undoTimer.current), [])

  const orderLines = Object.entries(cart)
    .map(([id, quantity]) => ({ item: items[id], quantity }))
    .filter((l) => l.item && !l.item.removed && l.quantity > 0)
  const hasOrder = orderLines.length > 0

  useEffect(() => {
    onOrderActiveChange?.(hasOrder)
    return () => onOrderActiveChange?.(false)
  }, [hasOrder, onOrderActiveChange])

  const offerUndo = (ids, text) => {
    if (!ids?.length) return
    clearTimeout(undoTimer.current)
    setUndo({ ids, text })
    undoTimer.current = setTimeout(() => setUndo(null), UNDO_MS)
  }

  const setQty = (id, qty) => {
    setCart((prev) => {
      if (qty <= 0) {
        const next = { ...prev }
        delete next[id]
        return next
      }
      return { ...prev, [id]: qty }
    })
  }

  const changeIcon = async (id, file) => {
    if (!file) return
    try {
      EventStore.updateItem({ id, icon: await resizeToDataUrl(file) })
    } catch {
      alert('خواندن این تصویر ممکن نبود')
    }
  }

  if (entries.length === 0) {
    return (
      <section className="empty">
        <div className="empty-cup">☕</div>
        <h2>هنوز کالایی ثبت نشده</h2>
        <p>اولین نوشیدنی یا خوراکی را اضافه کنید تا فروش را ثبت کنید.</p>
        <button className="btn primary" onClick={onAdd}>افزودن اولین کالا</button>
      </section>
    )
  }

  const totalRevenue = all.reduce((n, i) => n + i.revenue, 0)
  const profit = all.reduce((n, i) => n + i.profit, 0) // removed items still count: their sales stay in history
  const orderCount = orderLines.reduce((n, l) => n + l.quantity, 0)
  const orderTotal = cartTotal(orderLines)

  const handleConfirmOrder = ({ paymentMethod, customer, note, paid }) => {
    const ids = EventStore.sellOrder(
      orderLines.map((l) => ({ itemId: l.item.id, quantity: l.quantity })),
      { paymentMethod, customer, note, paid },
    )
    setCart({})
    offerUndo(ids, `سفارش (${fmtNum(orderCount)} عدد · ${fmtMoney(orderTotal)}) ثبت شد`)
  }

  return (
    <>
      <section className="stats">
        <div className="stat"><b>{fmtNum(entries.length)}</b><span>کالا</span></div>
        <div className="stat"><b>{fmtMoney(totalRevenue)}</b><span>جمع مبلغ کلی</span></div>
        {isManager && (
          <div className={`stat ${profit < 0 ? 'bad' : 'good'}`}><b>{fmtMoney(profit)}</b><span>سود کل</span></div>
        )}
      </section>

      <section className="grid">
        {entries.map((item, i) => {
          const qty = cart[item.id] || 0
          const unitProfit = item.price - item.cost
          const showChips = isManager || item.sold > 0
          return (
            <article key={item.id} className={`card ${qty > 0 ? 'selected' : ''}`} style={{ '--i': i }}>
              <div className="card-top">
                <label className="avatar-btn" title="تغییر آیکون">
                  <ItemAvatar title={item.title} icon={item.icon} />
                  <span className="avatar-edit" aria-hidden="true">✎</span>
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => { changeIcon(item.id, e.target.files[0]); e.target.value = '' }}
                  />
                </label>
                <div className="card-info">
                  <h3>{item.title}</h3>
                  <div className="meta">{fmtMoney(item.price)}</div>
                  {showChips && (
                    <div className="chips">
                      {isManager && (
                        <span className={`chip ${unitProfit < 0 ? 'bad' : 'good'}`}>سود هر واحد {fmtNum(unitProfit)}</span>
                      )}
                      {item.sold > 0 && <span className="chip">فروش {fmtNum(item.sold)}</span>}
                    </div>
                  )}
                </div>
                {qty > 0 && (
                  <div className="badge ok">
                    <span key={qty} className="pop">{fmtNum(qty)}</span>
                    <small>در سفارش</small>
                  </div>
                )}
              </div>
              <div className="card-actions">
                {qty === 0 ? (
                  <button className="btn primary grow" onClick={() => setQty(item.id, 1)}>انتخاب</button>
                ) : (
                  <QtyControl value={qty} onChange={(q) => setQty(item.id, q)} grow primaryPlus />
                )}
                <button className="btn ghost icon" onClick={() => setEditing(item)} title="ویرایش" aria-label="ویرایش">✎</button>
              </div>
            </article>
          )
        })}
      </section>

      {hasOrder && (
        <div className="order-bar">
          <div className="order-bar-info">
            <b>{fmtMoney(orderTotal)}</b>
            <small>{fmtNum(orderCount)} عدد انتخاب‌شده · جمع مبلغ کلی</small>
          </div>
          <button className="btn ghost" onClick={() => setCart({})}>پاک کردن</button>
          <button className="btn primary" onClick={() => setCheckingOut(true)}>تایید سفارش</button>
        </div>
      )}

      {undo && (
        <div className={`toast ${hasOrder ? 'above-bar' : ''}`} key={undo.ids[0]} style={{ '--ms': `${UNDO_MS}ms` }}>
          <span>{undo.text}</span>
          <button onClick={() => { EventStore.voidEntries(undo.ids); setUndo(null) }}>بازگرداندن</button>
        </div>
      )}
      {editing && <ItemForm item={editing} isManager={isManager} onClose={() => setEditing(null)} />}
      {checkingOut && (
        <OrderCheckout
          lines={orderLines}
          total={orderTotal}
          isManager={isManager}
          onUpdateQty={setQty}
          onConfirm={handleConfirmOrder}
          onClose={() => setCheckingOut(false)}
        />
      )}
    </>
  )
}
