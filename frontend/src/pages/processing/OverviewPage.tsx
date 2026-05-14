import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell,
} from 'recharts'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard        from '../../components/processing/KpiCard'
import EmptyState     from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, getNumericColumns, prepareChartData, sum, toNumber, fmtCurrency, CHART_COLORS } from '../../utils/workbookHelpers'

const TT_STYLE = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 0, fontSize: 12, color: 'var(--text-primary)' }
const TICK = { fill: 'var(--text-secondary)', fontSize: 11 }

export default function OverviewPage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data         = getPageData('overview')
  const expData      = getPageData('expenseTypes')
  const employeeData = getPageData('employees')

  if (!isLoaded) return <EmptyState type="no-workbook" />

  // KPI derivations
  const revenueCol  = data ? detectColumn(data.headers, 'revenue', 'income', 'amount', 'total') : null
  const budgetCol   = data ? detectColumn(data.headers, 'budget', 'allocated', 'plan') : null
  const ytdRevenue  = data && revenueCol ? sum(data, revenueCol) : 0
  const ytdBudget   = data && budgetCol  ? sum(data, budgetCol)  : 0
  const headcount   = employeeData ? employeeData.rows.length : 0
  const spendPct    = ytdBudget > 0 ? ((ytdRevenue / ytdBudget) * 100).toFixed(1) + '%' : '—'

  // Bar chart data
  const xKey    = data ? (detectColumn(data.headers, 'month', 'date', 'period', 'quarter') ?? data.headers[0]) : 'Month'
  const numCols = data ? getNumericColumns(data).slice(0, 3) : []
  const barData = data ? prepareChartData(data, xKey, numCols) : []

  // Donut data from expense types sheet
  const expCatCol = expData ? (detectColumn(expData.headers, 'category', 'type', 'name', 'expense') ?? expData.headers[0]) : ''
  const expAmtCol = expData ? (detectColumn(expData.headers, 'actual', 'spend', 'amount', 'cost') ?? getNumericColumns(expData)[0]) : ''
  const donutData = expData && expAmtCol
    ? expData.rows.map(r => ({ name: String(r[expCatCol] ?? ''), value: toNumber(r[expAmtCol]) })).filter(d => d.name && d.value > 0).slice(0, 8)
    : []

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Overview</h1>
        {data && <PageExportButton data={data} filename="processing_overview" />}
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        <KpiCard label="Total Headcount"  value={headcount > 0 ? String(headcount) : '—'} />
        <KpiCard label="Total Budget"     value={ytdBudget > 0 ? fmtCurrency(ytdBudget) : '—'} color="var(--accent-blue)" />
        <KpiCard label="YTD Revenue"      value={ytdRevenue > 0 ? fmtCurrency(ytdRevenue) : '—'} color="var(--success)" />
        <KpiCard label="YTD Spend %"      value={spendPct} />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: expData ? '2fr 1fr' : '1fr', gap: 20, marginBottom: 24 }}>
        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Revenue by Month</div>
          {data && barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={barData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey={xKey} tick={TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
                <YAxis tick={TICK} axisLine={false} tickLine={false} width={60} tickFormatter={v => fmtCurrency(Number(v))} />
                <Tooltip contentStyle={TT_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {numCols.map((col, i) => <Bar key={col} dataKey={col} fill={CHART_COLORS[i % CHART_COLORS.length]} radius={0} />)}
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ChartPlaceholder message={data ? 'No numeric columns detected' : 'Map the Overview sheet to populate'} />
          )}
        </div>

        {expData && (
          <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Expense Breakdown</div>
            {donutData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={donutData} cx="50%" cy="50%" innerRadius="55%" outerRadius="80%" dataKey="value" nameKey="name">
                    {donutData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={TT_STYLE} formatter={(v: unknown) => fmtCurrency(Number(v))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <ChartPlaceholder message="No expense data found" />
            )}
          </div>
        )}
      </div>

      {/* Summary table */}
      {data ? (
        <GenericTable data={data} title="Data Summary" />
      ) : (
        <EmptyState type="no-mapping" pageName="Overview" />
      )}
    </div>
  )
}

function ChartPlaceholder({ message }: { message: string }) {
  return (
    <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13, flexDirection: 'column', gap: 8 }}>
      <span style={{ fontSize: 28, opacity: 0.4 }}>📊</span>
      {message}
    </div>
  )
}

function GenericTable({ data, title }: { data: { headers: string[]; rows: Record<string, unknown>[] }; title: string }) {
  return (
    <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>{title}</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {data.headers.map(h => (
                <th key={h} style={{ padding: '10px 14px', textAlign: 'left', background: 'var(--bg-card)', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.slice(0, 50).map((row, i) => (
              <tr key={i} style={{ borderBottom: i < data.rows.length - 1 ? '1px solid var(--border)' : 'none' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-blue-dim)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                {data.headers.map(h => (
                  <td key={h} style={{ padding: '9px 14px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {String(row[h] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {data.rows.length > 50 && (
          <div style={{ padding: '10px 14px', fontSize: 11, color: 'var(--text-muted)', borderTop: '1px solid var(--border)' }}>
            Showing 50 of {data.rows.length} rows. Export to see all data.
          </div>
        )}
      </div>
    </div>
  )
}

