import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard from '../../components/processing/KpiCard'
import EmptyState from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, toNumber, sum, fmtCurrency, CHART_COLORS } from '../../utils/workbookHelpers'

const TT   = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 0, fontSize: 12, color: 'var(--text-primary)' }
const TICK = { fill: 'var(--text-secondary)', fontSize: 11 }

export default function SpecialProjectsPage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data = getPageData('specialProjects')

  if (!isLoaded) return <EmptyState type="no-workbook" />
  if (!data)     return <EmptyState type="no-mapping" pageName="Special Projects" />

  const nameCol     = detectColumn(data.headers, 'name', 'project', 'project name') ?? data.headers[0]
  const leadCol     = detectColumn(data.headers, 'lead', 'owner', 'manager', 'project lead', 'responsible')
  const budgetCol   = detectColumn(data.headers, 'budget', 'planned', 'planned cost', 'allocated')
  const actualCol   = detectColumn(data.headers, 'actual', 'actual cost', 'spent', 'cost')
  const statusCol   = detectColumn(data.headers, 'status', 'state', 'phase')
  const startCol    = detectColumn(data.headers, 'start', 'start date', 'begin', 'kickoff')
  const endCol      = detectColumn(data.headers, 'end', 'end date', 'due', 'deadline', 'completion')

  const totalBudget = budgetCol ? sum(data, budgetCol) : 0
  const totalActual = actualCol ? sum(data, actualCol) : 0

  const activeCount   = statusCol ? data.rows.filter(r => String(r[statusCol]).toLowerCase().includes('active')).length : 0
  const completeCount = statusCol ? data.rows.filter(r => String(r[statusCol]).toLowerCase().includes('complete')).length : 0

  // Chart: budget vs actual per project
  const chartData = data.rows.map(r => ({
    name: String(r[nameCol] ?? '').slice(0, 15),
    Budget: budgetCol ? toNumber(r[budgetCol]) : 0,
    Actual: actualCol ? toNumber(r[actualCol]) : 0,
  })).filter(d => d.Budget > 0 || d.Actual > 0)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Special Projects</h1>
        <PageExportButton data={data} filename="processing_special_projects" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        <KpiCard label="Total Projects" value={String(data.rows.length)} color="var(--accent-blue)" />
        {activeCount   > 0 && <KpiCard label="Active"   value={String(activeCount)}   color="var(--success)" />}
        {completeCount > 0 && <KpiCard label="Complete" value={String(completeCount)} />}
        {totalBudget > 0   && <KpiCard label="Total Budget" value={fmtCurrency(totalBudget)} />}
        {totalActual > 0   && <KpiCard label="Total Actual" value={fmtCurrency(totalActual)} color={totalActual > totalBudget ? 'var(--danger)' : 'var(--success)'} />}
      </div>

      {chartData.length > 0 && (
        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Budget vs Actual by Project</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" tick={TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
              <YAxis tick={TICK} axisLine={false} tickLine={false} width={65} tickFormatter={v => fmtCurrency(Number(v))} />
              <Tooltip contentStyle={TT} formatter={(v: unknown) => fmtCurrency(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Budget" fill={CHART_COLORS[0]} radius={0} />
              <Bar dataKey="Actual" fill={CHART_COLORS[4]} radius={0} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>All Projects</div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {data.headers.map(h => <th key={h} style={{ padding: '10px 14px', textAlign: 'left', background: 'var(--bg-card)', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row, i) => (
                <tr key={i} style={{ borderBottom: i < data.rows.length - 1 ? '1px solid var(--border)' : 'none' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-blue-dim)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  {data.headers.map(h => (
                    <td key={h} style={{ padding: '9px 14px', color: h === nameCol ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: h === nameCol ? 500 : 400, whiteSpace: 'nowrap' }}>
                      {h === statusCol
                        ? <ProjectStatusBadge value={String(row[h] ?? '')} />
                        : String(row[h] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function ProjectStatusBadge({ value }: { value: string }) {
  const lc = value.toLowerCase()
  let color = 'var(--warning)'
  let bg = 'var(--warning-dim)'
  if (lc.includes('complete') || lc.includes('done')) { color = 'var(--text-secondary)'; bg = 'var(--bg-surface)' }
  else if (lc.includes('active') || lc.includes('in progress')) { color = 'var(--success)'; bg = 'var(--success-dim)' }
  else if (lc.includes('risk') || lc.includes('overdue') || lc.includes('blocked')) { color = 'var(--danger)'; bg = 'var(--danger-dim)' }
  return <span style={{ fontSize: 11, fontWeight: 500, color, background: bg, padding: '2px 8px', borderRadius: 0 }}>{value}</span>
}

