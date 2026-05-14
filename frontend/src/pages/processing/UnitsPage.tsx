import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard from '../../components/processing/KpiCard'
import EmptyState from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, toNumber, sum, fmtNumber, CHART_COLORS } from '../../utils/workbookHelpers'

const TT   = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 0, fontSize: 12, color: 'var(--text-primary)' }
const TICK = { fill: 'var(--text-secondary)', fontSize: 11 }

export default function UnitsPage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data = getPageData('units')

  if (!isLoaded) return <EmptyState type="no-workbook" />
  if (!data)     return <EmptyState type="no-mapping" pageName="Units" />

  const monthCol   = detectColumn(data.headers, 'month', 'period', 'date', 'week') ?? data.headers[0]
  const unitsCol   = detectColumn(data.headers, 'units', 'processed', 'count', 'volume', 'loans')
  const targetCol  = detectColumn(data.headers, 'target', 'goal', 'plan', 'budget')
  const varCol     = detectColumn(data.headers, 'variance', 'diff', 'delta')

  const chartCols = [unitsCol, targetCol].filter(Boolean) as string[]
  const chartData = data.rows.map(r => {
    const entry: Record<string, string | number> = { [monthCol]: String(r[monthCol] ?? '') }
    chartCols.forEach(c => { entry[c] = toNumber(r[c]) })
    return entry
  })

  const totalUnits  = unitsCol  ? sum(data, unitsCol)  : 0
  const totalTarget = targetCol ? sum(data, targetCol) : 0
  const hitCount = unitsCol && targetCol
    ? data.rows.filter(r => toNumber(r[unitsCol]) >= toNumber(r[targetCol!])).length
    : 0

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Units</h1>
        <PageExportButton data={data} filename="processing_units" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        {totalUnits  > 0 && <KpiCard label="Total Units"   value={fmtNumber(totalUnits)}  color="var(--accent-blue)" />}
        {totalTarget > 0 && <KpiCard label="Total Target"  value={fmtNumber(totalTarget)} />}
        {unitsCol && targetCol && <KpiCard label="Periods on Target" value={`${hitCount} / ${data.rows.length}`} color={hitCount >= data.rows.length * 0.7 ? 'var(--success)' : 'var(--warning)'} />}
        {totalUnits > 0 && totalTarget > 0 && <KpiCard label="Overall %" value={`${((totalUnits / totalTarget) * 100).toFixed(1)}%`} color={totalUnits >= totalTarget ? 'var(--success)' : 'var(--danger)'} />}
      </div>

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, marginBottom: 24 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Units Processed vs Target</div>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey={monthCol} tick={TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
            <YAxis tick={TICK} axisLine={false} tickLine={false} width={55} tickFormatter={v => fmtNumber(Number(v))} />
            <Tooltip contentStyle={TT} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {chartCols.map((c, i) => (
              <Line key={c} type="monotone" dataKey={c} stroke={CHART_COLORS[i]} strokeWidth={2}
                strokeDasharray={c === targetCol ? '5 5' : undefined} dot={{ r: 3 }} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>Units Detail</div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {data.headers.map(h => <th key={h} style={{ padding: '10px 14px', textAlign: 'left', background: 'var(--bg-card)', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>{h}</th>)}
                {unitsCol && targetCol && <th style={{ padding: '10px 14px', textAlign: 'center', background: 'var(--bg-card)', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Status</th>}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row, i) => {
                const hit = unitsCol && targetCol && toNumber(row[unitsCol]) >= toNumber(row[targetCol!])
                return (
                  <tr key={i} style={{ borderBottom: i < data.rows.length - 1 ? '1px solid var(--border)' : 'none' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-blue-dim)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    {data.headers.map(h => <td key={h} style={{ padding: '9px 14px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{String(row[h] ?? '')}</td>)}
                    {unitsCol && targetCol && (
                      <td style={{ padding: '9px 14px', textAlign: 'center' }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: hit ? 'var(--success)' : 'var(--danger)', background: hit ? 'var(--success-dim)' : 'var(--danger-dim)', padding: '2px 8px', borderRadius: 0 }}>
                          {hit ? '✓ Hit' : '✗ Miss'}
                        </span>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

