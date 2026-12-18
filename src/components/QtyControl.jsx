import { fmtNum, toNum } from '../lib/format.js'

/** Stepper + numeric input for choosing an item quantity. */
export default function QtyControl({ value, onChange, grow = false, primaryPlus = false }) {
  const handleInput = (e) => {
    const raw = e.target.value
    if (raw === '') { onChange(0); return }
    const n = Math.floor(Math.max(0, toNum(raw)))
    onChange(n)
  }

  return (
    <div className={`qty-ctrl ${grow ? 'grow' : ''}`}>
      <button type="button" className="btn ghost icon" onClick={() => onChange(value - 1)} aria-label="کم کردن">−</button>
      <input
        className="qty-input"
        inputMode="numeric"
        aria-label="تعداد"
        value={fmtNum(value)}
        onFocus={(e) => e.target.select()}
        onChange={handleInput}
      />
      <button type="button" className={`btn ${primaryPlus ? 'primary' : 'ghost'} icon`} onClick={() => onChange(value + 1)} aria-label="زیاد کردن">+</button>
    </div>
  )
}
