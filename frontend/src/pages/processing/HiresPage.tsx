import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard from '../../components/processing/KpiCard'
import EmptyState from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, avg, toNumber, fmtCurrency, getUniqueValues, CHART_COLORS } from '../../utils/workbookHelpers'

const TT   = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 0, fontSize: 12, color: 'var(--text-primary)' }
const TICK = { fill: 'var(--text-secondary)', fontSize: 11 }

export default function HiresPage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data = getPageData('hires')

  if (!isLoaded) return <EmptyState type="no-workbook" />
  if (!data)     return <EmptyState type="no-mapping" pageName="Hires" />

  const nameCol    = detectColumn(data.headers, 'name', 'employee', 'hire') ?? data.headers[0]
  const monthCol   = detectColumn(data.headers, 'month', 'start date', 'start', 'hire date', 'date')
  const salaryCol  = detectColumn(data.headers, 'salary', 'pay', 'compensation', 'wage')
  const managerCol = detectColumn(data.headers, 'manager', 'hiring manager', 'supervisor', 'hired by')

  const avgSalary = salaryCol ? avg(data, salaryCol) : 0

  // Monthly hires chart
  const monthCounts: Record<string, number> = {}
  if (monthCol) {
    data.rows.forEach(r => {
      const m = String(r[monthCol] ?? 'Unknown')
      monthCounts[m] = (monthCounts[m] ?? 0) + 1
    })
  }
  const monthChart = Object.entries(monthCounts).map(([month, Hires]) => ({ month, Hires }))

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Hires</h1>
        <PageExportButton data={data} filename="processing_hires" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        <KpiCard label="YTD Hires" value={String(data.rows.length)} color="var(--success)" />
        {salaryCol && <KpiCard label="Avg Salary" value={fmtCurrency(avgSalary)} />}
        {managerCol && <KpiCard label="Hiring Managers" value={String(new Set(data.rows.map(r => r[managerCol])).size)} />}
      </div>

      {monthChart.length > 0 && (
        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Hires by Month</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={monthChart} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="month" tick={TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
              <YAxis tick={TICK} axisLine={false} tickLine={false} width={40} allowDecimals={false} />
              <Tooltip contentStyle={TT} />
              <Bar dataKey="Hires" fill={CHART_COLORS[3]} radius={0} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>New Hires</div>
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

