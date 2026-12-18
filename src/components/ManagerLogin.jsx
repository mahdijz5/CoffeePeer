import { useState } from 'react'
import { MANAGER_PASSWORD } from '../lib/auth.js'
import Sheet from './Sheet.jsx'

/** Password prompt to unlock the Manager (admin) panel. */
export default function ManagerLogin({ onUnlock, onClose }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (password === MANAGER_PASSWORD) {
      onUnlock()
      onClose()
    } else {
      setError('رمز عبور اشتباه است')
    }
  }

  return (
    <Sheet title="ورود به پنل مدیریت" onClose={onClose} onSubmit={handleSubmit}>
      <label className="field">
        <span>رمز عبور مدیریت</span>
        <input
          autoFocus
          type="password"
          dir="ltr"
          placeholder="••••"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setError('') }}
        />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn primary" disabled={!password}>ورود</button>
    </Sheet>
  )
}
