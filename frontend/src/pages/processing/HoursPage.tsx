import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard from '../../components/processing/KpiCard'
import EmptyState from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, toNumber, sum, fmtNumber, CHART_COLORS } from '../../utils/workbookHelpers'

const TT   = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 0, fontSize: 12, color: 'var(--text-primary)' }
const TICK = { fill: 'var(--text-secondary)', fontSize: 11 }

export default function HoursPage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data = getPageData('hours')

  if (!isLoaded) return <EmptyState type="no-workbook" />
  if (!data)     return <EmptyState type="no-mapping" pageName="Hours" />

  const weekCol     = detectColumn(data.headers, 'week', 'period', 'date', 'month') ?? data.headers[0]
  const empCol      = detectColumn(data.headers, 'employee', 'name', 'emp', 'staff')
  const regularCol  = detectColumn(data.headers, 'regular', 'regular hours', 'std hours', 'standard')
  const otCol       = detectColumn(data.headers, 'ot hours', 'overtime hours', 'ot', 'overtime')
  const totalCol    = detectColumn(data.headers, 'total', 'total hours', 'hours')

  const effectiveTotalCol = totalCol ?? regularCol
  const totalHours = effectiveTotalCol ? sum(data, effectiveTotalCol) : 0
  const totalOT    = otCol ? sum(data, otCol) : 0

  // Chart: hours by week
  const weekCounts: Record<string, { Regular: number; OT: number }> = {}
  data.rows.forEach(r => {
    const w = String(r[weekCol] ?? 'Unknown')
    if (!weekCounts[w]) weekCounts[w] = { Regular: 0, OT: 0 }
    weekCounts[w].Regular += regularCol ? toNumber(r[regularCol]) : 0
    weekCounts[w].OT      += otCol      ? toNumber(r[otCol])      : 0
  })
  const chartData = Object.entries(weekCounts).map(([week, vals]) => ({ week, ...vals }))

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Hours</h1>
        <PageExportButton data={data} filename="processing_hours" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        {totalHours > 0 && <KpiCard label="Total Hours"    value={fmtNumber(totalHours)} color="var(--accent-blue)" />}
        {totalOT    > 0 && <KpiCard label="Total OT Hours" value={fmtNumber(totalOT)}    color="var(--warning)" />}
        {empCol && <KpiCard label="Employees" value={String(new Set(data.rows.map(r => r[empCol])).size)} />}
        {totalHours > 0 && totalOT > 0 && <KpiCard label="OT %" value={`${((totalOT / totalHours) * 100).toFixed(1)}%`} color={totalOT / totalHours > 0.15 ? 'var(--danger)' : 'var(--success)'} />}
      </div>

      {chartData.length > 0 && (
        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Hours by Week</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="week" tick={TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
              <YAxis tick={TICK} axisLine={false} tickLine={false} width={50} tickFormatter={v => fmtNumber(Number(v))} />
              <Tooltip contentStyle={TT} />
              {regularCol && <Bar dataKey="Regular" fill={CHART_COLORS[0]} radius={0} stackId="a" />}
              {otCol      && <Bar dataKey="OT"      fill={CHART_COLORS[4]} radius={0} stackId="a" />}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>Hours Detail</div>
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
                    <td key={h} style={{ padding: '9px 14px', color: h === empCol ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: h === empCol ? 500 : 400, whiteSpace: 'nowrap' }}>
                      {String(row[h] ?? '')}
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

