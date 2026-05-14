import { useState, useMemo } from 'react'
import type { DepartmentMetrics } from '../types'
import ExportButtons from './ExportButtons'

interface Props {
  metrics: DepartmentMetrics[]
  loading?: boolean
}

type SortKey = keyof Pick<DepartmentMetrics, 'departmentName' | 'headCount' | 'totalRevenue' | 'expenses' | 'profitMargin' | 'openPositions'>
type SortDir = 'asc' | 'desc'

const PAGE_SIZE = 10

function fmt(n: number) {
  if (n === 0) return '—'
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(0)}K`
  return `$${n}`
}

export default function DataTable({ metrics, loading }: Props) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('totalRevenue')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [page, setPage] = useState(0)

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    const list = q
      ? metrics.filter(m => m.departmentName.toLowerCase().includes(q))
      : metrics

    return [...list].sort((a, b) => {
      const av = a[sortKey]
      const bv = b[sortKey]
      if (typeof av === 'string') return sortDir === 'asc' ? av.localeCompare(bv as string) : (bv as string).localeCompare(av)
      return sortDir === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number)
    })
  }, [metrics, search, sortKey, sortDir])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const pageItems = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
    setPage(0)
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <span style={{ color: 'var(--text-muted)', marginLeft: 4 }}>↕</span>
    return <span style={{ color: 'var(--accent-blue)', marginLeft: 4 }}>{sortDir === 'asc' ? '↑' : '↓'}</span>
  }

  const cols: { key: SortKey; label: string; align?: 'right' }[] = [
    { key: 'departmentName', label: 'Department' },
    { key: 'headCount',      label: 'Headcount',   align: 'right' },
    { key: 'openPositions',  label: 'Open Roles',  align: 'right' },
    { key: 'totalRevenue',   label: 'Total Revenue', align: 'right' },
    { key: 'expenses',       label: 'Expenses',    align: 'right' },
    { key: 'profitMargin',   label: 'Margin %',    align: 'right' },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <input
          type="text"
          placeholder="Search departments..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(0) }}
          style={{
            padding: '8px 14px', borderRadius: 'var(--radius-sm)', fontSize: 13,
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            color: 'var(--text-primary)', outline: 'none', width: 220,
            transition: 'border-color var(--transition)',
          }}
          onFocus={e => (e.target.style.borderColor = 'var(--accent-blue)')}
          onBlur={e => (e.target.style.borderColor = 'var(--border)')}
        />
        <ExportButtons metrics={metrics} />
      </div>

      <div style={{ overflowX: 'auto', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {cols.map(c => (
                <th
                  key={c.key}
                  onClick={() => toggleSort(c.key)}
                  style={{
                    padding: '12px 16px', textAlign: c.align ?? 'left',
                    background: 'var(--bg-card)', color: 'var(--text-secondary)',
                    fontWeight: 600, fontSize: 11, textTransform: 'uppercase',
                    letterSpacing: '0.06em', cursor: 'pointer', whiteSpace: 'nowrap',
                    userSelect: 'none',
                  }}
                >
                  {c.label}<SortIcon k={c.key} />
                </th>
              ))}
              <th style={{ padding: '12px 16px', background: 'var(--bg-card)', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Q1&nbsp;&nbsp;Q2&nbsp;&nbsp;Q3&nbsp;&nbsp;Q4
              </th>
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                  {Array.from({ length: 7 }).map((__, j) => (
                    <td key={j} style={{ padding: '12px 16px' }}>
                      <div style={{ height: 14, background: 'var(--border-light)', borderRadius: 0, width: j === 0 ? 140 : 60, animation: 'pulse 1.5s ease-in-out infinite' }} />
                    </td>
                  ))}
                </tr>
              ))
              : pageItems.map((m, idx) => (
                <tr
                  key={m.departmentId}
                  style={{
                    borderBottom: idx < pageItems.length - 1 ? '1px solid var(--border)' : 'none',
                    background: idx % 2 === 0 ? 'transparent' : 'var(--bg-row-alt)',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-blue-dim)')}
                  onMouseLeave={e => (e.currentTarget.style.background = idx % 2 === 0 ? 'transparent' : 'var(--bg-row-alt)')}
                >
                  <td style={{ padding: '11px 16px', fontWeight: 500 }}>{m.departmentName}</td>
                  <td style={{ padding: '11px 16px', textAlign: 'right', color: 'var(--text-secondary)' }}>{m.headCount}</td>
                  <td style={{ padding: '11px 16px', textAlign: 'right', color: m.openPositions > 0 ? 'var(--warning)' : 'var(--text-muted)' }}>{m.openPositions}</td>
                  <td style={{ padding: '11px 16px', textAlign: 'right', color: m.totalRevenue > 0 ? 'var(--success)' : 'var(--text-muted)' }}>{fmt(m.totalRevenue)}</td>
                  <td style={{ padding: '11px 16px', textAlign: 'right', color: 'var(--danger)' }}>{fmt(m.expenses)}</td>
                  <td style={{ padding: '11px 16px', textAlign: 'right' }}>
                    {m.profitMargin > 0
                      ? <span style={{ color: 'var(--success)', fontWeight: 600 }}>{m.profitMargin.toFixed(1)}%</span>
                      : m.profitMargin < 0
                        ? <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{m.profitMargin.toFixed(1)}%</span>
                        : <span style={{ color: 'var(--text-muted)' }}>N/A</span>
                    }
                  </td>
                  <td style={{ padding: '11px 16px' }}>
                    <div style={{ display: 'flex', gap: 3 }}>
                      {[m.q1Revenue, m.q2Revenue, m.q3Revenue, m.q4Revenue].map((rev, qi) => {
                        const max = Math.max(m.q1Revenue, m.q2Revenue, m.q3Revenue, m.q4Revenue)
                        const h = max > 0 ? Math.max(4, Math.round((rev / max) * 24)) : 4
                        return (
                          <div key={qi} title={`Q${qi + 1}: $${rev.toLocaleString()}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 12 }}>
                            <div style={{ height: 24, display: 'flex', alignItems: 'flex-end' }}>
                              <div style={{ width: 8, height: h, background: rev > 0 ? 'var(--accent-blue)' : 'var(--border)', borderRadius: '2px 2px 0 0', opacity: 0.8 }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 12 }}>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <PageBtn onClick={() => setPage(p => p - 1)} disabled={page === 0}>‹ Prev</PageBtn>
          <PageBtn onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1}>Next ›</PageBtn>
        </div>
      )}
    </div>
  )
}

function PageBtn({ onClick, disabled, children }: { onClick: () => void; disabled: boolean; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '5px 12px', borderRadius: 'var(--radius-sm)', fontSize: 12,
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        color: disabled ? 'var(--text-muted)' : 'var(--text-secondary)',
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      {children}
    </button>
  )
}

