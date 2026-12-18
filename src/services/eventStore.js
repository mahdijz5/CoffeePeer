import {
  makeCreatedEvent, makeUpdatedEvent, makeSoldEvent, makeRemovedEvent, makeVoidedEvent,
  makeCustomerRenamedEvent, makeCustomerRemovedEvent, makeDebtAddedEvent, makeDebtPaidEvent,
  makeExpenseAddedEvent, generateId,
} from '../types/events.js'
import { PAY, allocatePaid } from '../lib/payment.js'
import { useStore } from '../store/index.js'
import { getConfig, queueSync } from './githubSync.js'

/**
 * EventStore stamps new events, appends them to the local log (Zustand,
 * persisted) and queues a batched GitHub sync. Always succeeds locally.
 */
export const EventStore = {
  /** @param {{ op: string, data: any, timestamp: number }} event */
  /** @returns {string} the new event's id */
  append(event) {
    return this.appendMany([event])[0]
  },

  /** Append multiple events atomically in one store update and sync batch. @returns {string[]} */
  appendMany(events) {
    if (!events?.length) return []
    const device = getConfig()?.deviceId
    const stamped = events.map((event) => ({ ...event, id: generateId(), device }))
    useStore.getState().addEvents(stamped)
    queueSync()
    return stamped.map((e) => e.id)
  },

  addItem(item) {
    this.append(makeCreatedEvent(item))
  },

  updateItem(updates) {
    this.append(makeUpdatedEvent(updates))
  },

  /**
   * Record a whole multi-item order with a single payment method.
   * When paymentMethod is PAY.CREDIT (`نسیه`), optional `paid` supports partial payment (defaults to 0);
   * the unpaid rest is opened as a customer debt across order lines.
   * @param {Array<{ itemId: string, quantity: number }>} lines
   * @param {{ paymentMethod?: string, customer?: string, note?: string, paid?: number }} opts
   * @returns {string[]} created sale event ids (for voidEntries)
   */
  sellOrder(lines, { paymentMethod = PAY.POS, customer = '', note = '', paid } = {}) {
    const items = useStore.getState().items
    const c = customer.trim()
    const nt = note.trim()
    const orderId = generateId()
    const isCredit = paymentMethod === PAY.CREDIT
    const valid = lines
      .map(({ itemId, quantity }) => ({ item: items[itemId], quantity }))
      .filter((l) => l.item && l.quantity > 0)
    if (!valid.length) return []

    const lineTotals = valid.map(({ item, quantity }) => quantity * item.price)
    const total = lineTotals.reduce((a, b) => a + b, 0)
    const paidPerLine = isCredit && c
      ? allocatePaid(lineTotals, paid === undefined ? 0 : Math.min(total, Math.max(0, paid)))
      : null

    const events = valid.map(({ item, quantity }, idx) => {
      const linePaid = paidPerLine ? paidPerLine[idx] : undefined
      const owes = linePaid !== undefined && linePaid < lineTotals[idx]
      return makeSoldEvent({
        itemId: item.id,
        quantity,
        price: item.price,
        cost: item.cost,
        paymentMethod,
        orderId,
        ...(c && { customer: c }),
        ...(nt && { note: nt }),
        ...(owes && { paid: linePaid }),
      })
    })
    return this.appendMany(events)
  },

  /** Hide the item from the menu; its sales stay in history and reports. */
  removeItem(id) {
    this.append(makeRemovedEvent({ id }))
  },

  /** A general cost such as salary or rent. @returns {string} its id (for voidEntry) */
  addExpense({ title, amount, note = '' }) {
    const nt = note.trim()
    return this.append(makeExpenseAddedEvent({ title: title.trim(), amount, ...(nt && { note: nt }) }))
  },

  /** A debt without a purchase. @returns {string} its id */
  addDebt({ customer, amount, note = '' }) {
    const nt = note.trim()
    return this.append(makeDebtAddedEvent({ customer: customer.trim(), amount, ...(nt && { note: nt }) }))
  },

  /** A (part-)payment of a debt. @returns {string} the payment's id (for voidEntry) */
  payDebt(debtId, amount, note = '') {
    const nt = note.trim()
    return this.append(makeDebtPaidEvent({ debtId, amount, ...(nt && { note: nt }) }))
  },

  /** Rename a customer everywhere in the history; an existing name merges the two customers. */
  renameCustomer(from, to) {
    this.append(makeCustomerRenamedEvent({ from, to: to.trim() }))
  },

  /** Remove a customer from the list; their sales stay in history and reports, just without the name. */
  removeCustomer(name) {
    this.append(makeCustomerRemovedEvent({ name }))
  },

  /** Cancel a single event (by its event id): it disappears from history and reports. */
  voidEntry(id) {
    this.append(makeVoidedEvent({ id }))
  },

  /** Cancel multiple events at once (e.g. an entire order). */
  voidEntries(ids) {
    if (!ids?.length) return
    this.appendMany(ids.map((id) => makeVoidedEvent({ id })))
  },
}
