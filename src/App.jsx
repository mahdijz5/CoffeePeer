import { useEffect, useState, useSyncExternalStore } from 'react'
import SyncStatus from './components/SyncStatus'
import Logo from './components/Logo'
import ItemList from './components/ItemList'
import ItemForm from './components/ItemForm'
import History from './components/History'
import Reports from './components/Reports'
import Customers from './components/Customers'
import Debts from './components/Debts'
import Setup from './components/Setup'
import ManagerLogin from './components/ManagerLogin'
import { ROLES } from './lib/auth'
import { getConfig, startSync } from './services/githubSync'
import { useStore } from './store'

const OPERATOR_TABS = [['stock', '☕', 'فروش'], ['history', '🧾', 'تاریخچه'], ['customers', '👥', 'مشتریان'], ['debts', '💳', 'بدهی‌ها']]
const MANAGER_TABS = [...OPERATOR_TABS, ['reports', '📊', 'گزارش‌ها']]

function App() {
  const [tab, setTab] = useState('stock')
  const [role, setRole] = useState(ROLES.OPERATOR)
  const [showManagerLogin, setShowManagerLogin] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [hasOrder, setHasOrder] = useState(false)
  const [configured, setConfigured] = useState(() => !!getConfig())
  const [editing, setEditing] = useState(false) // reopen Setup to change repo/token
  // The log loads asynchronously from IndexedDB. Don't render or sync before it has: a pull would be
  // overwritten by the late hydration while its file sha is already cached, losing those events.
  const hydrated = useSyncExternalStore(useStore.persist.onFinishHydration, useStore.persist.hasHydrated)

  useEffect(() => (hydrated && configured && !editing ? startSync() : undefined), [hydrated, configured, editing])

  if (!hydrated) return <div className="bg" aria-hidden="true"><i /><i /><i /></div>

  const isManager = role === ROLES.MANAGER
  const tabs = isManager ? MANAGER_TABS : OPERATOR_TABS

  const handleManagerClick = () => {
    if (isManager) {
      setRole(ROLES.OPERATOR)
      if (tab === 'reports') setTab('stock')
    } else {
      setShowManagerLogin(true)
    }
  }

  return (
    <>
      <div className="bg" aria-hidden="true"><i /><i /><i /></div>
      {!configured || editing ? (
        <Setup
          onDone={() => { setConfigured(true); setEditing(false) }}
          onCancel={configured ? () => setEditing(false) : undefined}
        />
      ) : (
        <main className={`app ${tab === 'stock' && hasOrder ? 'has-order' : ''}`}>
          <header className="topbar">
            <div className="brand">
              <Logo />
              <h1>کافی‌پیر</h1>
            </div>
            <div className="topbar-actions">
              <button
                className={`role-btn ${isManager ? 'active' : ''}`}
                onClick={handleManagerClick}
                title={isManager ? 'خروج از پنل مدیریت' : 'ورود به پنل مدیریت'}
              >
                {isManager ? '👑 مدیریت (خروج)' : '🔒 پنل مدیریت'}
              </button>
              <SyncStatus onSettings={() => setEditing(true)} />
            </div>
          </header>
          <div key={tab} className="view">
            {tab === 'stock' && <ItemList isManager={isManager} onAdd={() => setShowForm(true)} onOrderActiveChange={setHasOrder} />}
            {tab === 'history' && <History isManager={isManager} />}
            {tab === 'customers' && <Customers isManager={isManager} />}
            {tab === 'debts' && <Debts />}
            {tab === 'reports' && isManager && <Reports />}
          </div>
          {tab === 'stock' && !hasOrder && <button className="fab" onClick={() => setShowForm(true)} aria-label="افزودن کالا">+</button>}
          {showForm && <ItemForm isManager={isManager} onClose={() => setShowForm(false)} />}
          {showManagerLogin && <ManagerLogin onUnlock={() => setRole(ROLES.MANAGER)} onClose={() => setShowManagerLogin(false)} />}
          <nav className="tabs">
            <div className="tabs-in" role="tablist">
              {tabs.map(([k, icon, label]) => (
                <button key={k} className="tab" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
                  <span aria-hidden="true">{icon}</span><span className="tab-label">{label}</span>
                </button>
              ))}
            </div>
          </nav>
        </main>
      )}
    </>
  )
}

export default App
