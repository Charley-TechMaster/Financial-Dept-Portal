import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard from '../../components/processing/KpiCard'
import EmptyState from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, toNumber, sum, fmtCurrency, CHART_COLORS } from '../../utils/workbookHelpers'

const TT   = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 0, fontSize: 12, color: 'var(--text-primary)' }
const TICK = { fill: 'var(--text-secondary)', fontSize: 11 }

export default function EarningsPage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data = getPageData('earnings')

  if (!isLoaded) return <EmptyState type="no-workbook" />
  if (!data)     return <EmptyState type="no-mapping" pageName="Earnings" />

  const monthCol   = detectColumn(data.headers, 'month', 'period', 'date', 'quarter') ?? data.headers[0]
  const grossCol   = detectColumn(data.headers, 'gross', 'gross earnings', 'total earnings', 'earnings')
  const deductCol  = detectColumn(data.headers, 'deductions', 'deduction', 'taxes', 'withholding')
  const netCol     = detectColumn(data.headers, 'net', 'net earnings', 'net pay', 'take home')

  const chartCols = [grossCol, deductCol, netCol].filter(Boolean) as string[]
  const chartData = data.rows.map(r => {
    const entry: Record<string, string | number> = { [monthCol]: String(r[monthCol] ?? '') }
    chartCols.forEach(c => { entry[c] = toNumber(r[c]) })
    return entry
  })

  const ytdGross = grossCol ? sum(data, grossCol) : 0
  const ytdNet   = netCol   ? sum(data, netCol)   : 0
  const ytdDed   = deductCol ? sum(data, deductCol) : 0

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Earnings</h1>
        <PageExportButton data={data} filename="processing_earnings" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        {ytdGross > 0 && <KpiCard label="YTD Gross Earnings" value={fmtCurrency(ytdGross)} color="var(--accent-blue)" />}
        {ytdDed   > 0 && <KpiCard label="YTD Deductions"     value={fmtCurrency(ytdDed)}   color="var(--danger)"      />}
        {ytdNet   > 0 && <KpiCard label="YTD Net Earnings"   value={fmtCurrency(ytdNet)}   color="var(--success)"     />}
      </div>

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, marginBottom: 24 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Earnings by Month</div>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey={monthCol} tick={TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
            <YAxis tick={TICK} axisLine={false} tickLine={false} width={65} tickFormatter={v => fmtCurrency(Number(v))} />
            <Tooltip contentStyle={TT} formatter={(v: unknown) => fmtCurrency(Number(v))} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {chartCols.map((c, i) => <Bar key={c} dataKey={c} fill={CHART_COLORS[i]} radius={0} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>Earnings Detail</div>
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
                  {data.headers.map(h => <td key={h} style={{ padding: '9px 14px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{String(row[h] ?? '')}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

