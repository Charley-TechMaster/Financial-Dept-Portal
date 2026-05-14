import { NavLink, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'
import ThemeToggle  from '../../components/ThemeToggle'
import UploadBar    from '../../components/processing/UploadBar'

import OverviewPage          from './OverviewPage'
import EmployeesPage         from './EmployeesPage'
import ExpenseTypesPage      from './ExpenseTypesPage'
import StatisticsPage        from './StatisticsPage'
import SubscriptionCostsPage from './SubscriptionCostsPage'
import HiresPage             from './HiresPage'
import EarningsPage          from './EarningsPage'
import UnitsPage             from './UnitsPage'
import HoursPage             from './HoursPage'
import OvertimePage          from './OvertimePage'
import SpecialProjectsPage   from './SpecialProjectsPage'
import LoanVolumePage        from './LoanVolumePage'

const NAV_ITEMS: { path: string; label: string; icon: string }[] = [
  { path: 'overview',          label: 'Overview',           icon: '◈' },
  { path: 'employees',         label: 'Employees',          icon: '👥' },
  { path: 'expense-types',     label: 'Expense Types',      icon: '💳' },
  { path: 'statistics',        label: 'Statistics',         icon: '📊' },
  { path: 'subscription-costs',label: 'Subscription Costs', icon: '🔄' },
  { path: 'hires',             label: 'Hires',              icon: '➕' },
  { path: 'earnings',          label: 'Earnings',           icon: '💰' },
  { path: 'units',             label: 'Units',              icon: '📦' },
  { path: 'hours',             label: 'Hours',              icon: '⏱' },
  { path: 'overtime',          label: 'Overtime',           icon: '⚡' },
  { path: 'special-projects',  label: 'Special Projects',   icon: '🎯' },
  { path: 'loan-volume',       label: 'Loan Volume',        icon: '🏦' },
]

export default function ProcessingDashboard() {
  const navigate = useNavigate()
  const { isDark, toggleTheme } = useTheme()

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      {/* Top bar */}
      <header style={{
        height: 60, flexShrink: 0, background: 'var(--bg-card)',
        borderBottom: '1px solid var(--border)', padding: '0 24px',
        display: 'flex', alignItems: 'center', gap: 16,
        position: 'sticky', top: 0, zIndex: 100, boxShadow: 'var(--shadow-card)',
      }}>
        <button
          onClick={() => navigate('/')}
          style={{
            display: 'flex', alignItems: 'center', gap: 7, padding: '6px 12px',
            borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)',
            border: '1px solid var(--border)', color: 'var(--text-secondary)',
            fontSize: 12, fontWeight: 500, cursor: 'pointer', flexShrink: 0,
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'var(--accent-blue-border)'
            e.currentTarget.style.color = 'var(--accent-blue)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border)'
            e.currentTarget.style.color = 'var(--text-secondary)'
          }}
        >
          ← Back to Portal
        </button>

        <div style={{ width: 1, height: 22, background: 'var(--border-light)', flexShrink: 0 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 0, background: '#06b6d422',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, color: '#06b6d4', fontWeight: 700, flexShrink: 0,
          }}>P</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>Processing Department</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1 }}>Financial Dashboard</div>
          </div>
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          <ThemeToggle isDark={isDark} onToggle={toggleTheme} />
          <div style={{ width: 1, height: 22, background: 'var(--border-light)' }} />
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'right' }}>
            <div style={{ color: 'var(--text-secondary)' }}>charley@barrettfinancial.com</div>
            <div>Administrator</div>
          </div>
          <div style={{
            width: 30, height: 30, borderRadius: '50%', background: 'var(--accent-blue-dim)',
            border: '1px solid var(--accent-blue-border)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 11, fontWeight: 600, color: 'var(--accent-blue)', flexShrink: 0,
          }}>C</div>
        </div>
      </header>

      {/* Upload bar */}
      <UploadBar />

      {/* Body */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Sidebar */}
        <aside style={{
          width: 220, flexShrink: 0, overflowY: 'auto',
          background: 'var(--bg-card)', borderRight: '1px solid var(--border)',
        }}>
          <div style={{ padding: '14px 12px 8px', fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            Pages
          </div>
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.path}
              to={`/processing/${item.path}`}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 14px', margin: '1px 8px', borderRadius: 'var(--radius-sm)',
                textDecoration: 'none', fontSize: 13, fontWeight: isActive ? 600 : 400,
                color: isActive ? 'var(--accent-blue)' : 'var(--text-secondary)',
                background: isActive ? 'var(--accent-blue-dim)' : 'transparent',
              })}
              onMouseEnter={e => {
                const el = e.currentTarget as HTMLAnchorElement
                if (!el.getAttribute('data-active')) {
                  el.style.background = 'var(--bg-card-hover)'
                  el.style.color = 'var(--text-primary)'
                }
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLAnchorElement
                if (!el.getAttribute('data-active')) {
                  el.style.background = ''
                  el.style.color = ''
                }
              }}
            >
              <span style={{ fontSize: 14, width: 18, textAlign: 'center', flexShrink: 0 }}>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
          <div style={{ height: 16 }} />
        </aside>

        {/* Main content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          <Routes>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview"           element={<OverviewPage />} />
            <Route path="employees"          element={<EmployeesPage />} />
            <Route path="expense-types"      element={<ExpenseTypesPage />} />
            <Route path="statistics"         element={<StatisticsPage />} />
            <Route path="subscription-costs" element={<SubscriptionCostsPage />} />
            <Route path="hires"              element={<HiresPage />} />
            <Route path="earnings"           element={<EarningsPage />} />
            <Route path="units"              element={<UnitsPage />} />
            <Route path="hours"              element={<HoursPage />} />
            <Route path="overtime"           element={<OvertimePage />} />
            <Route path="special-projects"   element={<SpecialProjectsPage />} />
            <Route path="loan-volume"        element={<LoanVolumePage />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

