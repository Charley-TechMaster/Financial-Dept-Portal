import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import OverviewTab  from '../components/tabs/OverviewTab'
import AWSApiTab    from '../components/tabs/AWSApiTab'
import FilesTab     from '../components/tabs/FilesTab'
import AuditLogTab  from '../components/tabs/AuditLogTab'
import ThemeToggle  from '../components/ThemeToggle'
import { useTheme } from '../hooks/useTheme'

type TabId = 'overview' | 'aws-api' | 'files' | 'audit'

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview'     },
  { id: 'aws-api',  label: 'AWS API'      },
  { id: 'files',    label: 'Files & Data' },
  { id: 'audit',    label: 'Audit Log'    },
]

export default function Portal() {
  const location = useLocation()
  const [activeTab, setActiveTab] = useState<TabId>(
    (location.state as { tab?: TabId } | null)?.tab ?? 'overview'
  )
  const { isDark, toggleTheme } = useTheme()

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
      <header style={{
        background: 'var(--nav-bg)', borderBottom: '1px solid var(--border-color)',
        padding: '0 32px', height: 64, display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 0, background: 'var(--badge-bg)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: 12, color: '#fff', flexShrink: 0, letterSpacing: '0.02em',
          }}>BFG</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--nav-text)', lineHeight: 1.2 }}>
              Barrett Financial Group
            </div>
            <div style={{ fontSize: 11, color: 'var(--nav-subtext)', lineHeight: 1, marginTop: 2 }}>
              Department Analytics Hub
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <ThemeToggle isDark={isDark} onToggle={toggleTheme} />
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--nav-subtext)' }}>2026</span>
        </div>
      </header>

      <nav style={{ background: 'var(--nav-bg)', borderBottom: '1px solid var(--border-color)', padding: '0 32px', display: 'flex' }}>
        {TABS.map(tab => {
          const isActive = activeTab === tab.id
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              padding: '13px 20px', background: 'transparent', border: 'none',
              borderBottom: `2px solid ${isActive ? 'var(--sidebar-active-text)' : 'transparent'}`,
              color: isActive ? 'var(--nav-text)' : 'var(--nav-subtext)',
              fontSize: 13, fontWeight: isActive ? 600 : 400, cursor: 'pointer',
              transition: 'color 0.18s ease, border-color 0.18s ease', marginBottom: -1,
            }}
            onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = 'var(--nav-text)' }}
            onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = 'var(--nav-subtext)' }}>
              {tab.label}
            </button>
          )
        })}
      </nav>

      <main style={{ flex: 1, padding: '28px 32px', maxWidth: 1440, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
        {activeTab === 'overview' && <OverviewTab />}
        {activeTab === 'aws-api'  && <AWSApiTab  />}
        {activeTab === 'files'    && <FilesTab   />}
        {activeTab === 'audit'    && <AuditLogTab />}
      </main>

      <footer style={{
        borderTop: '1px solid var(--border-color)', padding: '12px 32px', display: 'flex',
        justifyContent: 'space-between', alignItems: 'center', fontSize: 11,
        color: 'var(--text-muted)', background: 'var(--nav-bg)',
      }}>
        <span style={{ color: 'var(--nav-subtext)' }}>© 2026 Barrett Financial Group. All rights reserved.</span>
        <span style={{ display: 'flex', gap: 16 }}>
          <span style={{ color: 'var(--nav-subtext)' }}>AWS Region: us-east-1</span>
          <span style={{ color: 'var(--success)' }}>● All Systems Operational</span>
        </span>
      </footer>
    </div>
  )
}

