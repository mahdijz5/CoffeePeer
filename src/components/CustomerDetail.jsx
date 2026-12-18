import { useStore } from '../store/index.js'
import { groupSalesByOrder } from '../lib/payment.js'
import { fmtNum, fmtMoney, fmtDate, fmtDateTime, normName } from '../lib/format.js'
import ItemAvatar from './ItemAvatar.jsx'
import PaymentChip from './PaymentChip.jsx'
import Sheet from './Sheet.jsx'

/** Everything one customer bought, grouped by order (profit/cost hidden for Operator). */
export default function CustomerDetail({ customer, isManager = false, onClose }) {
  const sales = useStore((s) => s.sales)
  const items = useStore((s) => s.items)

  const rows = sales.filter((s) => s.customer && normName(s.customer) === customer.key)
  const groups = groupSalesByOrder(rows)
  const cost = rows.reduce((n, s) => n + s.qty * s.cost, 0)
  const summary = [
    ['تعداد فروش', fmtNum(customer.sales)],
    ['تعداد کالا', fmtNum(customer.units)],
    ['جمع خرید', fmtMoney(customer.revenue)],
    ...(isManager ? [
      ['هزینه تولید', fmtMoney(cost)],
      ['سود', fmtMoney(customer.profit), customer.profit < 0 ? 'bad' : 'good'],
    ] : []),
    ['میانگین هر فروش', fmtMoney(customer.sales ? customer.revenue / customer.sales : 0)],
  ]

  return (
    <Sheet wide title={`خریدهای ${customer.name}`} onClose={onClose} onSubmit={(e) => e.preventDefault()}>
      <div className="stats">
        {summary.map(([label, value, tone = '']) => (
          <div key={label} className={`stat ${tone}`}><b>{value}</b><span>{label}</span></div>
        ))}
      </div>
      <p className="muted">
        اولین خرید: {fmtDate(rows[0]?.ts ?? customer.lastTs)} · آخرین خرید: {fmtDate(customer.lastTs)}
      </p>

      <div className="rows">
        {groups.map((g) => {
          const single = g.lines.length === 1
          const first = g.lines[0]
          return (
            <article key={g.key} className="rowcard">
              <ItemAvatar title={single ? first.title : `سفارش ${fmtNum(g.qty)}`} icon={single ? items[first.itemId]?.icon : ''} className="small" />
              <div className="rowcard-main">
                <b>{single ? first.title : `سفارش (${fmtNum(g.qty)} عدد)`}</b>
                <small>{fmtDateTime(g.ts)}</small>
                {!single && (
                  <ul className="order-group-lines">
                    {g.lines.map((l) => (
                      <li key={l.id}>
                        <span dir="auto">{l.title}</span>
                        <small>{fmtNum(l.qty)} × {fmtNum(l.price)}{isManager ? ` · هزینه ${fmtNum(l.cost)}` : ''}</small>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="chips">
                  {single && <span className="chip">{fmtNum(first.qty)} × {fmtNum(first.price)}</span>}
                  {single && isManager && <span className="chip">هزینه واحد {fmtNum(first.cost)}</span>}
                  <PaymentChip paymentMethod={g.paymentMethod} revenue={g.revenue} paid={g.paid} />
                </div>
                {g.note && <p className="note" dir="auto">📝 {g.note}</p>}
              </div>
              <div className="rowcard-amount">
                <b>{fmtMoney(g.revenue)}</b>
                {isManager && <small className={g.profit < 0 ? 'bad' : 'good'}>سود {fmtNum(g.profit)}</small>}
              </div>
            </article>
          )
        })}
      </div>
    </Sheet>
  )
}
