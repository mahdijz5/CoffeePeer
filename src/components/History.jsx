import { useState } from 'react'
import { EventStore } from '../services/eventStore.js'
import { useStore } from '../store/index.js'
import { groupSalesByOrder } from '../lib/payment.js'
import { fmtNum, fmtMoney, fmtDateTime } from '../lib/format.js'
import ItemAvatar from './ItemAvatar.jsx'
import PaymentChip from './PaymentChip.jsx'
import Expenses from './Expenses.jsx'

const PAGE = 40

/** Sales history grouped by order (newest first) or general expenses. Deleting an order voids all its lines. */
export default function History({ isManager = false }) {
  const sales = useStore((s) => s.sales)
  const items = useStore((s) => s.items)
  const [shown, setShown] = useState(PAGE)
  const [kind, setKind] = useState('sales') // 'sales' | 'expenses'
  const [openNotes, setOpenNotes] = useState(() => new Set())
  const toggleNote = (id) => setOpenNotes((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n })

  const groups = groupSalesByOrder(sales)

  const remove = (g) => {
    const label = g.lines.length > 1
      ? `سفارش (${fmtNum(g.qty)} عدد · ${fmtMoney(g.revenue)}) حذف شود؟`
      : `فروش «${g.lines[0].title}» حذف شود؟`
    if (confirm(label)) EventStore.voidEntries(g.ids)
  }

  const switcher = (
    <div className="seg" role="tablist">
      {[['sales', 'فروش‌ها'], ['expenses', 'هزینه‌ها']].map(([k, label]) => (
        <button key={k} role="tab" aria-selected={kind === k} onClick={() => setKind(k)}>{label}</button>
      ))}
    </div>
  )

  if (kind === 'expenses') return <section>{switcher}<Expenses isManager={isManager} /></section>
  if (groups.length === 0) return <section>{switcher}<p className="muted center">هنوز فروشی ثبت نشده.</p></section>

  return (
    <section>
      {switcher}
      <div className="rows">
        {groups.slice(0, shown).map((g, i) => {
          const single = g.lines.length === 1
          const first = g.lines[0]
          return (
            <article key={g.key} className="rowcard" style={{ '--i': Math.min(i, 12) }}>
              <ItemAvatar title={single ? first.title : `سفارش ${fmtNum(g.qty)}`} icon={single ? items[first.itemId]?.icon : ''} className="small" />
              <div className="rowcard-main">
                <b>{single ? first.title : `سفارش (${fmtNum(g.qty)} عدد)`}</b>
                <small>{fmtDateTime(g.ts)}</small>
                {!single && (
                  <ul className="order-group-lines">
                    {g.lines.map((l) => (
                      <li key={l.id}>
                        <span dir="auto">{l.title}</span>
                        <small>{fmtNum(l.qty)} × {fmtNum(l.price)}</small>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="chips">
                  {single && <span className="chip">{fmtNum(first.qty)} × {fmtNum(first.price)}</span>}
                  <PaymentChip paymentMethod={g.paymentMethod} revenue={g.revenue} paid={g.paid} />
                  {g.customer && <span className="chip">👤 {g.customer}</span>}
                  {g.note && (
                    <button className="chip note-btn" aria-expanded={openNotes.has(g.key)} onClick={() => toggleNote(g.key)}>📝 یادداشت</button>
                  )}
                </div>
                {g.note && openNotes.has(g.key) && <p className="note" dir="auto">{g.note}</p>}
              </div>
              <div className="rowcard-amount">
                <b>{fmtMoney(g.revenue)}</b>
                {isManager && <small className={g.profit < 0 ? 'bad' : 'good'}>سود {fmtNum(g.profit)}</small>}
              </div>
              <button className="icon-btn danger" onClick={() => remove(g)} title="حذف" aria-label="حذف">🗑</button>
            </article>
          )
        })}
      </div>
      {groups.length > shown && <button className="btn ghost more" onClick={() => setShown(shown + PAGE)}>نمایش بیشتر</button>}
    </section>
  )
}
