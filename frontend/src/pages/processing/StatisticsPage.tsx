import { useState, useMemo } from 'react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard from '../../components/processing/KpiCard'
import EmptyState from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, getNumericColumns, prepareChartData, sum, avg, fmtCurrency, fmtNumber, CHART_COLORS } from '../../utils/workbookHelpers'

const TT = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 0, fontSize: 12, color: 'var(--text-primary)' }
const TICK = { fill: 'var(--text-secondary)', fontSize: 11 }

export default function StatisticsPage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data = getPageData('statistics')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  if (!isLoaded) return <EmptyState type="no-workbook" />
  if (!data)     return <EmptyState type="no-mapping" pageName="Statistics" />

  const xKey    = detectColumn(data.headers, 'month', 'date', 'period', 'quarter', 'week') ?? data.headers[0]
  const numCols = getNumericColumns(data).slice(0, 5)

  const filtered = useMemo(() => {
    let rows = data.rows
    if (dateFrom) rows = rows.filter(r => String(r[xKey]) >= dateFrom)
    if (dateTo)   rows = rows.filter(r => String(r[xKey]) <= dateTo)
    return rows
  }, [data.rows, xKey, dateFrom, dateTo])

  const filteredData = { ...data, rows: filtered }
  const chartData = prepareChartData(filteredData, xKey, numCols)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Statistics</h1>
        <PageExportButton data={data} filename="processing_statistics" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        {numCols.slice(0, 4).map(col => {
          const total = sum(filteredData, col)
          return <KpiCard key={col} label={col} value={total > 10000 ? fmtCurrency(total) : fmtNumber(total)} />
        })}
      </div>

      {/* Date range filter */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Date range:</span>
        <input type="text" value={dateFrom} onChange={e => setDateFrom(e.target.value)} placeholder="From (e.g. Jan)"
          style={{ padding: '6px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontSize: 12, outline: 'none', width: 130 }}
          onFocus={e => (e.target.style.borderColor = 'var(--accent-blue)')}
          onBlur={e => (e.target.style.borderColor = 'var(--border)')}
        />
        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>
        <input type="text" value={dateTo} onChange={e => setDateTo(e.target.value)} placeholder="To (e.g. Dec)"
          style={{ padding: '6px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontSize: 12, outline: 'none', width: 130 }}
          onFocus={e => (e.target.style.borderColor = 'var(--accent-blue)')}
          onBlur={e => (e.target.style.borderColor = 'var(--border)')}
        />
        {(dateFrom || dateTo) && <button onClick={() => { setDateFrom(''); setDateTo('') }} style={{ padding: '5px 10px', borderRadius: 'var(--radius-sm)', background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 11, cursor: 'pointer' }}>Clear</button>}
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{filtered.length} rows</span>
      </div>

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, marginBottom: 24 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Key Metrics Over Time</div>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey={xKey} tick={TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
            <YAxis tick={TICK} axisLine={false} tickLine={false} width={65} tickFormatter={v => fmtNumber(Number(v))} />
            <Tooltip contentStyle={TT} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {numCols.map((col, i) => <Line key={col} type="monotone" dataKey={col} stroke={CHART_COLORS[i % CHART_COLORS.length]} strokeWidth={2} dot={false} />)}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        {numCols.slice(0, 4).map(col => (
          <KpiCard key={col} label={`Avg ${col}`} value={fmtNumber(avg(filteredData, col))} sub={`across ${filtered.length} rows`} />
        ))}
      </div>

      <GenericTable data={filteredData} />
    </div>
  )
}

function GenericTable({ data }: { data: { headers: string[]; rows: Record<string, unknown>[] } }) {
  return (
    <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>Data</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {data.headers.map(h => <th key={h} style={{ padding: '10px 14px', textAlign: 'left', background: 'var(--bg-card)', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.rows.slice(0, 100).map((row, i) => (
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
  )
}

