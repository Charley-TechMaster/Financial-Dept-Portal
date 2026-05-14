import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { useProcessingData } from '../../context/ProcessingContext'
import KpiCard from '../../components/processing/KpiCard'
import EmptyState from '../../components/processing/EmptyState'
import PageExportButton from '../../components/processing/PageExportButton'
import { detectColumn, toNumber, sum, fmtCurrency, getUniqueValues, CHART_COLORS } from '../../utils/workbookHelpers'

const TT   = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 0, fontSize: 12, color: 'var(--text-primary)' }
const TICK = { fill: 'var(--text-secondary)', fontSize: 11 }

export default function SubscriptionCostsPage() {
  const { isLoaded, getPageData } = useProcessingData()
  const data = getPageData('subscriptionCosts')

  if (!isLoaded) return <EmptyState type="no-workbook" />
  if (!data)     return <EmptyState type="no-mapping" pageName="Subscription Costs" />

  const vendorCol  = detectColumn(data.headers, 'vendor', 'service', 'software', 'name', 'tool') ?? data.headers[0]
  const catCol     = detectColumn(data.headers, 'category', 'type', 'group')
  const annualCol  = detectColumn(data.headers, 'annual', 'yearly', 'annual cost', 'year')
  const monthlyCol = detectColumn(data.headers, 'monthly', 'month', 'monthly cost')
  const renewalCol = detectColumn(data.headers, 'renewal', 'renews', 'expiry', 'expiration')
  const statusCol  = detectColumn(data.headers, 'status', 'active', 'state')

  const totalAnnual = annualCol ? sum(data, annualCol) : 0

  // Chart: annual cost by category
  const cats = catCol ? getUniqueValues(data, catCol) : []
  const catChart = cats.map(cat => {
    const rows = data.rows.filter(r => String(r[catCol!]) === cat)
    const annual = annualCol ? rows.reduce((s, r) => s + toNumber(r[annualCol]), 0) : 0
    return { category: cat, Annual: annual }
  }).filter(d => d.Annual > 0)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Subscription Costs</h1>
        <PageExportButton data={data} filename="processing_subscriptions" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        <KpiCard label="Total Annual Cost" value={totalAnnual > 0 ? fmtCurrency(totalAnnual) : '—'} color="var(--danger)" />
        <KpiCard label="Subscriptions" value={String(data.rows.length)} />
        {catCol && <KpiCard label="Categories" value={String(cats.length)} />}
        {annualCol && monthlyCol && <KpiCard label="Monthly Equiv." value={fmtCurrency(totalAnnual / 12)} />}
      </div>

      {catChart.length > 0 && (
        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Annual Cost by Category</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={catChart} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="category" tick={TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
              <YAxis tick={TICK} axisLine={false} tickLine={false} width={65} tickFormatter={v => fmtCurrency(Number(v))} />
              <Tooltip contentStyle={TT} formatter={(v: unknown) => fmtCurrency(Number(v))} />
              <Bar dataKey="Annual" fill={CHART_COLORS[0]} radius={0} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 600 }}>All Subscriptions</div>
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
                    <td key={h} style={{ padding: '9px 14px', color: h === vendorCol ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: h === vendorCol ? 500 : 400, whiteSpace: 'nowrap' }}>
                      {h === statusCol ? <StatusBadge value={String(row[h] ?? '')} /> : String(row[h] ?? '')}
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

function StatusBadge({ value }: { value: string }) {
  const lc = value.toLowerCase()
  const color = lc.includes('active') ? 'var(--success)' : lc.includes('cancel') || lc.includes('expired') ? 'var(--danger)' : 'var(--warning)'
  const bg = lc.includes('active') ? 'var(--success-dim)' : lc.includes('cancel') || lc.includes('expired') ? 'var(--danger-dim)' : 'var(--warning-dim)'
  return <span style={{ fontSize: 11, fontWeight: 500, color, background: bg, padding: '2px 8px', borderRadius: 0 }}>{value}</span>
}

