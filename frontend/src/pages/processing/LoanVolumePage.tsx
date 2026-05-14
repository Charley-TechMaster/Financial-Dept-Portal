import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard from '../../components/processing/KpiCard'
import EmptyState from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, toNumber, sum, fmtCurrency, fmtNumber, CHART_COLORS } from '../../utils/workbookHelpers'

const TT   = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 0, fontSize: 12, color: 'var(--text-primary)' }
const TICK = { fill: 'var(--text-secondary)', fontSize: 11 }

export default function LoanVolumePage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data = getPageData('loanVolume')

  if (!isLoaded) return <EmptyState type="no-workbook" />
  if (!data)     return <EmptyState type="no-mapping" pageName="Loan Volume" />

  const monthCol    = detectColumn(data.headers, 'month', 'period', 'date', 'quarter') ?? data.headers[0]
  const newLoansCol = detectColumn(data.headers, 'new loans', 'loans', 'count', 'originations', 'volume')
  const valueCol    = detectColumn(data.headers, 'loan value', 'value', 'amount', 'total value', 'balance')
  const avgSizeCol  = detectColumn(data.headers, 'avg loan', 'avg size', 'average', 'avg loan size')
  const payoffsCol  = detectColumn(data.headers, 'payoffs', 'payoff', 'paid off', 'closings')

  const ytdLoans   = newLoansCol ? sum(data, newLoansCol) : 0
  const ytdValue   = valueCol    ? sum(data, valueCol)    : 0
  const ytdPayoffs = payoffsCol  ? sum(data, payoffsCol)  : 0

  const chartCols = [newLoansCol, payoffsCol].filter(Boolean) as string[]
  const chartData = data.rows.map(r => {
    const entry: Record<string, string | number> = { [monthCol]: String(r[monthCol] ?? '') }
    chartCols.forEach(c => { entry[c] = toNumber(r[c]) })
    if (valueCol) entry[valueCol] = toNumber(r[valueCol])
    return entry
  })

  const allChartCols = [...chartCols, ...(valueCol && !chartCols.includes(valueCol) ? [] : [])].filter(Boolean)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Loan Volume</h1>
        <PageExportButton data={data} filename="processing_loan_volume" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        {ytdLoans   > 0 && <KpiCard label="YTD Loans"    value={fmtNumber(ytdLoans)}   color="var(--accent-blue)" />}
        {ytdValue   > 0 && <KpiCard label="YTD Value"    value={fmtCurrency(ytdValue)} color="var(--success)"     />}
        {ytdPayoffs > 0 && <KpiCard label="YTD Payoffs"  value={fmtNumber(ytdPayoffs)} color="var(--warning)"     />}
        {ytdLoans > 0 && ytdValue > 0 && <KpiCard label="Avg Loan Size" value={fmtCurrency(ytdValue / ytdLoans)} />}
      </div>

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, marginBottom: 24 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Loan Volume by Month</div>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey={monthCol} tick={TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
            <YAxis tick={TICK} axisLine={false} tickLine={false} width={55} tickFormatter={v => fmtNumber(Number(v))} />
            <Tooltip contentStyle={TT} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {newLoansCol && <Line type="monotone" dataKey={newLoansCol} stroke={CHART_COLORS[0]} strokeWidth={2} dot={{ r: 3 }} />}
            {payoffsCol  && <Line type="monotone" dataKey={payoffsCol}  stroke={CHART_COLORS[4]} strokeWidth={2} dot={{ r: 3 }} strokeDasharray="5 5" />}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>Loan Volume Detail</div>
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

