import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard from '../../components/processing/KpiCard'
import EmptyState from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, toNumber, sum, fmtCurrency, fmtNumber, CHART_COLORS } from '../../utils/workbookHelpers'

const TT   = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 0, fontSize: 12, color: 'var(--text-primary)' }
const TICK = { fill: 'var(--text-secondary)', fontSize: 11 }

export default function OvertimePage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data = getPageData('overtime')

  if (!isLoaded) return <EmptyState type="no-workbook" />
  if (!data)     return <EmptyState type="no-mapping" pageName="Overtime" />

  const nameCol   = detectColumn(data.headers, 'name', 'employee', 'emp') ?? data.headers[0]
  const deptCol   = detectColumn(data.headers, 'dept', 'department', 'team', 'group')
  const otHrsCol  = detectColumn(data.headers, 'ot hours', 'overtime hours', 'ot', 'overtime')
  const otRateCol = detectColumn(data.headers, 'ot rate', 'rate', 'overtime rate', 'hourly rate')
  const otPayCol  = detectColumn(data.headers, 'ot pay', 'overtime pay', 'overtime cost', 'cost', 'pay')
  const monthCol  = detectColumn(data.headers, 'month', 'period', 'date', 'week')

  const totalOTCost = otPayCol ? sum(data, otPayCol) : 0
  const totalOTHrs  = otHrsCol ? sum(data, otHrsCol) : 0

  // Chart: OT cost by month (or dept if no month col)
  const groupKey = monthCol ?? deptCol
  const monthTotals: Record<string, number> = {}
  if (groupKey && otPayCol) {
    data.rows.forEach(r => {
      const key = String(r[groupKey] ?? 'Unknown')
      monthTotals[key] = (monthTotals[key] ?? 0) + toNumber(r[otPayCol])
    })
  }
  const chartData = Object.entries(monthTotals).map(([label, OTPay]) => ({ label, OTPay }))

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Overtime</h1>
        <PageExportButton data={data} filename="processing_overtime" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        {totalOTCost > 0 && <KpiCard label="Total OT Cost"  value={fmtCurrency(totalOTCost)} color="var(--danger)"      />}
        {totalOTHrs  > 0 && <KpiCard label="Total OT Hours" value={fmtNumber(totalOTHrs)}    color="var(--warning)"     />}
        <KpiCard label="Employees w/ OT" value={String(data.rows.length)} />
        {deptCol && <KpiCard label="Departments" value={String(new Set(data.rows.map(r => r[deptCol])).size)} />}
      </div>

      {chartData.length > 0 && (
        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>OT Cost by {monthCol ? 'Month' : 'Department'}</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" tick={TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
              <YAxis tick={TICK} axisLine={false} tickLine={false} width={65} tickFormatter={v => fmtCurrency(Number(v))} />
              <Tooltip contentStyle={TT} formatter={(v: unknown) => fmtCurrency(Number(v))} />
              <Bar dataKey="OTPay" name="OT Pay" fill={CHART_COLORS[4]} radius={0} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>Overtime Detail</div>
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

