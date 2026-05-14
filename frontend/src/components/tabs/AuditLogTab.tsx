import { useState, useMemo } from 'react'
import { useAuditLogs } from '../../hooks/useApi'
import type { AuditLog } from '../../types'

type StatusFilter = 'all' | 'success' | 'failure' | 'processing' | 'pending'

const STATUS_STYLES: Record<string, { color: string; bg: string }> = {
  success:    { color: '#22c55e', bg: 'rgba(34,197,94,0.12)'   },
  failure:    { color: '#ef4444', bg: 'rgba(239,68,68,0.12)'   },
  processing: { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)'  },
  pending:    { color: '#8892a4', bg: 'rgba(136,146,164,0.12)' },
}

function fmtTime(iso: string) {
  const d = new Date(iso)
  const today = new Date()
  const isToday = d.toDateString() === today.toDateString()
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  return isToday ? `Today ${time}` : `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ${time}`
}

export default function AuditLogTab() {
  const { data: logs, loading, refetch } = useAuditLogs()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    let list = logs
    if (statusFilter !== 'all') list = list.filter(l => l.status === statusFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(l =>
        l.user.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.resource.toLowerCase().includes(q) ||
        l.ipAddress.includes(q)
      )
    }
    return list
  }, [logs, statusFilter, search])

  const counts = useMemo(() => ({
    success:    logs.filter(l => l.status === 'success').length,
    failure:    logs.filter(l => l.status === 'failure').length,
    processing: logs.filter(l => l.status === 'processing').length,
  }), [logs])

  return (
    <div>
      {/* Summary row */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          { label: 'Success',    count: counts.success,    color: '#22c55e' },
          { label: 'Failed',     count: counts.failure,    color: '#ef4444' },
          { label: 'Processing', count: counts.processing, color: '#f59e0b' },
        ].map(s => (
          <div key={s.label} className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: `1px solid ${s.color}44`, borderRadius: 'var(--radius-sm)', padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, display: 'inline-block' }} />
            <span style={{ fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: s.color }}>{s.count}</span>
          </div>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
          <button
            onClick={refetch}
            style={{ padding: '7px 14px', borderRadius: 'var(--radius-sm)', background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer' }}
          >
            ↺ Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Search user, action, resource..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            padding: '7px 14px', borderRadius: 'var(--radius-sm)', fontSize: 13,
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            color: 'var(--text-primary)', outline: 'none', width: 260,
          }}
          onFocus={e => (e.target.style.borderColor = 'var(--accent-blue)')}
          onBlur={e => (e.target.style.borderColor = 'var(--border)')}
        />
        {(['all', 'success', 'failure', 'processing'] as StatusFilter[]).map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            style={{
              padding: '6px 14px', borderRadius: 0, fontSize: 12, fontWeight: 500,
              cursor: 'pointer', transition: 'all var(--transition)',
              background: statusFilter === s ? (s === 'all' ? 'var(--accent-blue)' : STATUS_STYLES[s]?.bg ?? 'var(--accent-blue-dim)') : 'transparent',
              color: statusFilter === s ? (s === 'all' ? '#fff' : STATUS_STYLES[s]?.color ?? 'var(--accent-blue)') : 'var(--text-secondary)',
              border: `1px solid ${statusFilter === s ? (s === 'all' ? 'var(--accent-blue)' : (STATUS_STYLES[s]?.color ?? 'var(--accent-blue)') + '66') : 'var(--border)'}`,
            }}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
        <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 4 }}>
          {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      {/* Log table */}
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Timestamp', 'User', 'Action', 'Resource', 'IP Address', 'Status'].map((h, i) => (
                <th key={i} style={{ padding: '11px 14px', textAlign: 'left', background: 'var(--bg-card)', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                  {Array.from({ length: 6 }).map((__, j) => (
                    <td key={j} style={{ padding: '11px 14px' }}>
                      <div style={{ height: 12, background: 'var(--border-light)', borderRadius: 0, width: [120, 160, 90, 180, 100, 70][j], animation: 'pulse 1.5s ease-in-out infinite' }} />
                    </td>
                  ))}
                </tr>
              ))
              : filtered.map((log: AuditLog, idx) => {
                const sc = STATUS_STYLES[log.status] ?? STATUS_STYLES.pending
                return (
                  <tr
                    key={log.id}
                    style={{ borderBottom: idx < filtered.length - 1 ? '1px solid var(--border)' : 'none' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-blue-dim)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '10px 14px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{fmtTime(log.timestamp)}</td>
                    <td style={{ padding: '10px 14px', maxWidth: 180 }}>
                      <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: log.user === 'system' ? 'var(--accent-blue)' : log.user === 'unknown' ? 'var(--danger)' : 'var(--text-secondary)' }}>
                        {log.user}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                      <code style={{ fontSize: 11, color: 'var(--accent-blue)', fontFamily: 'monospace' }}>{log.action}</code>
                    </td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-secondary)', maxWidth: 220 }}>
                      <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {log.resource}
                      </span>
                      {log.details && (
                        <span style={{ display: 'block', fontSize: 10, color: 'var(--danger)', marginTop: 2 }}>{log.details}</span>
                      )}
                    </td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: 11, whiteSpace: 'nowrap' }}>{log.ipAddress}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ fontSize: 11, fontWeight: 500, color: sc.color, background: sc.bg, padding: '2px 9px', borderRadius: 0, whiteSpace: 'nowrap' }}>
                        {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                )
              })
            }
          </tbody>
        </table>
        {!loading && filtered.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>No log entries match the current filter.</div>
        )}
      </div>
    </div>
  )
}

