import { useState, useMemo } from 'react'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard from '../../components/processing/KpiCard'
import EmptyState from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, avg, toNumber, fmtCurrency, getUniqueValues } from '../../utils/workbookHelpers'

export default function EmployeesPage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data = getPageData('employees')
  const [search, setSearch]       = useState('')
  const [statusFilter, setStatus] = useState('All')
  const [sortKey, setSortKey]     = useState('')
  const [sortDir, setSortDir]     = useState<'asc' | 'desc'>('asc')

  if (!isLoaded) return <EmptyState type="no-workbook" />
  if (!data)     return <EmptyState type="no-mapping" pageName="Employees" />

  const nameCol   = detectColumn(data.headers, 'name', 'employee', 'full name')   ?? data.headers[0]
  const statusCol = detectColumn(data.headers, 'status', 'active', 'employment')  ?? ''
  const salaryCol = detectColumn(data.headers, 'salary', 'pay', 'wage', 'rate')   ?? ''

  const statuses = statusCol ? ['All', ...getUniqueValues(data, statusCol)] : ['All']
  const avgSalary = salaryCol ? avg(data, salaryCol) : 0

  const filtered = useMemo(() => {
    let rows = data.rows
    if (statusFilter !== 'All' && statusCol) rows = rows.filter(r => String(r[statusCol]) === statusFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      rows = rows.filter(r => data.headers.some(h => String(r[h] ?? '').toLowerCase().includes(q)))
    }
    if (sortKey) {
      rows = [...rows].sort((a, b) => {
        const av = String(a[sortKey] ?? ''), bv = String(b[sortKey] ?? '')
        const an = toNumber(a[sortKey]), bn = toNumber(b[sortKey])
        const cmp = an !== 0 || bn !== 0 ? an - bn : av.localeCompare(bv)
        return sortDir === 'asc' ? cmp : -cmp
      })
    }
    return rows
  }, [data.rows, search, statusFilter, statusCol, sortKey, sortDir, data.headers])

  function toggleSort(k: string) {
    if (sortKey === k) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(k); setSortDir('asc') }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Employees</h1>
        <PageExportButton data={data} filename="processing_employees" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 20 }}>
        <KpiCard label="Total Headcount" value={String(data.rows.length)} />
        {salaryCol && <KpiCard label="Avg Salary" value={fmtCurrency(avgSalary)} color="var(--success)" />}
        {statusCol && <KpiCard label="Active" value={String(data.rows.filter(r => String(r[statusCol]).toLowerCase().includes('active')).length)} />}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search employees..."
          style={{ padding: '7px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontSize: 12, outline: 'none', width: 220 }}
          onFocus={e => (e.target.style.borderColor = 'var(--accent-blue)')}
          onBlur={e => (e.target.style.borderColor = 'var(--border)')}
        />
        {statusCol && (
          <select value={statusFilter} onChange={e => setStatus(e.target.value)}
            style={{ padding: '7px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontSize: 12, cursor: 'pointer', outline: 'none' }}>
            {statuses.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{filtered.length} employees</span>
      </div>

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {data.headers.map(h => (
                  <th key={h} onClick={() => toggleSort(h)} style={{ padding: '10px 14px', textAlign: 'left', background: 'var(--bg-card)', color: sortKey === h ? 'var(--accent-blue)' : 'var(--text-secondary)', fontWeight: 600, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none' }}>
                    {h}{sortKey === h ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ' ↕'}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 100).map((row, i) => (
                <tr key={i}
                  style={{ borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-blue-dim)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  {data.headers.map(h => (
                    <td key={h} style={{ padding: '9px 14px', color: h === nameCol ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: h === nameCol ? 500 : 400, whiteSpace: 'nowrap' }}>
                      {h === statusCol
                        ? <StatusBadge value={String(row[h] ?? '')} />
                        : String(row[h] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length > 100 && (
          <div style={{ padding: '10px 14px', fontSize: 11, color: 'var(--text-muted)', borderTop: '1px solid var(--border)' }}>
            Showing 100 of {filtered.length} rows. Export to see all.
          </div>
        )}
      </div>
    </div>
  )
}

function StatusBadge({ value }: { value: string }) {
  const lc = value.toLowerCase()
  const color = lc.includes('active') ? 'var(--success)' : lc.includes('terminat') || lc.includes('inactive') ? 'var(--danger)' : 'var(--warning)'
  const bg = lc.includes('active') ? 'var(--success-dim)' : lc.includes('terminat') || lc.includes('inactive') ? 'var(--danger-dim)' : 'var(--warning-dim)'
  return (
    <span style={{ fontSize: 11, fontWeight: 500, color, background: bg, padding: '2px 8px', borderRadius: 0 }}>{value}</span>
  )
}

