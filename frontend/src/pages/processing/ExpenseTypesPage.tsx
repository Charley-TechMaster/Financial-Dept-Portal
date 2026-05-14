import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard from '../../components/processing/KpiCard'
import EmptyState from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, toNumber, fmtCurrency, sum, CHART_COLORS } from '../../utils/workbookHelpers'

const TT = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 0, fontSize: 12, color: 'var(--text-primary)' }
const TICK = { fill: 'var(--text-secondary)', fontSize: 11 }

export default function ExpenseTypesPage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data = getPageData('expenseTypes')

  if (!isLoaded) return <EmptyState type="no-workbook" />
  if (!data)     return <EmptyState type="no-mapping" pageName="Expense Types" />

  const catCol    = detectColumn(data.headers, 'category', 'type', 'name', 'expense') ?? data.headers[0]
  const budgetCol = detectColumn(data.headers, 'budget', 'planned', 'allocated')
  const actualCol = detectColumn(data.headers, 'actual', 'spend', 'spent', 'amount')
  const varianceCol = detectColumn(data.headers, 'variance', 'diff', 'difference')

  const totalBudget = budgetCol ? sum(data, budgetCol) : 0
  const totalActual = actualCol ? sum(data, actualCol) : 0
  const overCount   = actualCol && budgetCol ? data.rows.filter(r => toNumber(r[actualCol]) > toNumber(r[budgetCol!])).length : 0

  const chartCols = [budgetCol, actualCol].filter(Boolean) as string[]
  const chartData = data.rows.map(r => {
    const entry: Record<string, string | number> = { [catCol]: String(r[catCol] ?? '') }
    chartCols.forEach(c => { entry[c] = toNumber(r[c]) })
    return entry
  })

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Expense Types</h1>
        <PageExportButton data={data} filename="processing_expense_types" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        {totalBudget > 0 && <KpiCard label="Total Budget"  value={fmtCurrency(totalBudget)} color="var(--accent-blue)" />}
        {totalActual > 0 && <KpiCard label="Total Actual"  value={fmtCurrency(totalActual)} color={totalActual > totalBudget ? 'var(--danger)' : 'var(--success)'} />}
        {overCount > 0   && <KpiCard label="Over Budget"   value={String(overCount)} color="var(--danger)" sub="categories" />}
      </div>

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, marginBottom: 24 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Spend by Category</div>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey={catCol} tick={{ ...TICK, fontSize: 10 }} axisLine={{ stroke: 'var(--border)' }} tickLine={false} angle={-30} textAnchor="end" interval={0} />
            <YAxis tick={TICK} axisLine={false} tickLine={false} width={65} tickFormatter={v => fmtCurrency(Number(v))} />
            <Tooltip contentStyle={TT} formatter={(v: unknown) => fmtCurrency(Number(v))} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {chartCols.map((c, i) => <Bar key={c} dataKey={c} fill={CHART_COLORS[i]} radius={0} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Colour-coded table */}
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>Expense Detail</div>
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
              {data.rows.map((row, i) => {
                const actual  = actualCol  ? toNumber(row[actualCol])  : null
                const budget  = budgetCol  ? toNumber(row[budgetCol!]) : null
                const isOver  = actual !== null && budget !== null && actual > budget
                const isUnder = actual !== null && budget !== null && actual <= budget
                const rowBg   = isOver ? 'rgba(239,68,68,0.06)' : isUnder ? 'rgba(34,197,94,0.05)' : 'transparent'
                return (
                  <tr key={i} style={{ borderBottom: i < data.rows.length - 1 ? '1px solid var(--border)' : 'none', background: rowBg }}>
                    {data.headers.map(h => (
                      <td key={h} style={{ padding: '9px 14px', color: h === catCol ? 'var(--text-primary)' : 'var(--text-secondary)', whiteSpace: 'nowrap', fontWeight: h === catCol ? 500 : 400 }}>
                        {h === actualCol && isOver  ? <span style={{ color: 'var(--danger)' }}>{String(row[h] ?? '')}</span>  :
                         h === actualCol && isUnder ? <span style={{ color: 'var(--success)' }}>{String(row[h] ?? '')}</span> :
                         String(row[h] ?? '')}
                      </td>
                    ))}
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

