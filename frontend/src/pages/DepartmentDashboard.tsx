import { useState, useMemo, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList,
} from 'recharts'
import { useDataPipeline, normOrgMatch } from '../context/DataPipelineContext'
import { formatName } from '../utils/nameUtils'
import ThemeToggle from '../components/ThemeToggle'
import { useTheme } from '../hooks/useTheme'
import { DEPARTMENTS } from '../data/mockData'
import type { EmployeeRecord, LaborRecord, EarningsRecord, TurnoverRecord } from '../types/pipeline'
import ProcUnitsPage      from './processing/UnitsPage'
import ProcLoanVolumePage from './processing/LoanVolumePage'

// ── types ─────────────────────────────────────────────────────────────────────

type PageId = 'overview' | 'employees' | 'hires' | 'labor' | 'wages' | 'expenses' | 'subscriptions' | 'hours' | 'overtime' | 'statistics' | 'units' | 'loans'

const DEPT_COLORS: Record<string, string> = {
  ADMIN: '#6c7ae0', BI: '#4a9eff', COMP: '#f59e0b', CORP: '#22c55e',
  CORR: '#a855f7', LOA: '#ec4899', HR: '#14b8a6', MKT: '#f97316',
  PAY: '#84cc16', PROC: '#3b5bdb', REC: '#e879f9', SALES: '#4d7cfe',
  BRE: '#fb923c',
}

const LABOR_LABELS: { key: keyof LaborRecord; label: string; color: string }[] = [
  { key: 'salaryEarnings', label: 'Salary Labor Cost',  color: 'var(--accent-info)' },
  { key: 'bonus',          label: 'Bonus',             color: 'var(--accent-earnings)' },
  { key: 'employerTaxes',  label: 'Employer Taxes',   color: 'var(--accent-taxes)' },
  { key: 'commission',     label: 'Commission',        color: '#a855f7' },
  { key: 'hourlyEarnings', label: 'Hourly Labor Cost',  color: '#14b8a6' },
  { key: 'overtime',       label: 'Overtime',          color: 'var(--accent-taxes)' },
  { key: 'pto',            label: 'Paid Time Off',     color: '#84cc16' },
  { key: 'expenses',       label: 'Expenses',          color: '#fb923c' },
  { key: 'nec1099',        label: '1099-NEC',          color: '#e879f9' },
  { key: 'sick',           label: 'Sick',              color: '#06b6d4' },
  { key: 'holiday',        label: 'Holiday',           color: '#6c7ae0' },
]

const PAY_ITEMS = ['Regular Salary Earn', 'Regular Hourly Earn', 'Overtime Earn', 'Blended OT AMT', 'Double Time CA'] as const
const PAY_COLORS: Record<string, string> = {
  'Regular Salary Earn': '#4a9eff', 'Regular Hourly Earn': '#22c55e',
  'Overtime Earn': '#f97316', 'Blended OT AMT': '#a855f7', 'Double Time CA': '#ec4899',
}

// ── helpers ───────────────────────────────────────────────────────────────────

function dollar(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(1)}K`
  return `$${n.toFixed(0)}`
}
function currency(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n ?? 0)
}
// Re-export from context so filtering logic stays in sync
function normDept(s: string) { return normOrgMatch(s) }
function isNewHire(status: string, reason = ''): boolean {
  return /\b(hired|new\s*hire|rehire)\b/i.test(status + ' ' + reason)
}
function isTermination(status: string, reason = ''): boolean {
  return /terminat|inactive|resign|voluntary|involuntary|retired|laid\s*off|separat/i.test(status + ' ' + reason)
}
function shortName(name: string, max = 16) { const n = formatName(name); return n.length > max ? n.slice(0, max - 1) + '…' : n }

// ── shared UI atoms ───────────────────────────────────────────────────────────

function MetricCard({ label, value, sub, color = 'var(--text-primary)' }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderLeft: `4px solid ${color}`, borderRadius: 0, padding: '18px 22px', flex: '1 1 0', minWidth: 0 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color, letterSpacing: '-0.03em', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-hint)', marginTop: 6 }}>{sub}</div>}
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', paddingBottom: 12, marginBottom: 16, borderBottom: '1px solid var(--border-color)' }}>
      {children}
    </div>
  )
}

function ChartCard({ title, children, height = 320, accentColor }: { title: string; children: React.ReactNode; height?: number; accentColor?: string }) {
  return (
    <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        {accentColor && <div style={{ width: 10, height: 10, background: accentColor, flexShrink: 0 }} />}
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{title}</span>
      </div>
      <div style={{ height }}>{children}</div>
    </div>
  )
}

function NoData() {
  return <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No data available for this section</div>
}

function TH({ children, right, color = 'var(--accent-blue)' }: { children: React.ReactNode; right?: boolean; color?: string }) {
  const { isDark } = useTheme()
  return <th style={{ textAlign: right ? 'right' : 'left', padding: '0 12px 10px 0', fontSize: 11, fontWeight: isDark ? 600 : 500, color, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>{children}</th>
}

function TD({ children, right, muted, secondary }: { children: React.ReactNode; right?: boolean; muted?: boolean; secondary?: boolean }) {
  const color = muted ? 'var(--text-hint)' : secondary ? 'var(--text-secondary)' : 'var(--text-primary)'
  return <td style={{ textAlign: right ? 'right' : 'left', padding: '7px 12px 7px 0', color, fontSize: 12, whiteSpace: 'nowrap' }}>{children}</td>
}

// ── Overview sub-components ───────────────────────────────────────────────────

function OverviewKPICard({ label, value, sub, topColor, valueColor }: {
  label: string; value: string; sub?: string; topColor: string; valueColor?: string
}) {
  return (
    <div style={{
      background: 'var(--card-outer-bg)',
      border: '0.5px solid var(--border-color)',
      borderTop: `3px solid ${topColor}`,
      borderRadius: 0,
      padding: '22px 24px',
      flex: '1 1 0',
      minWidth: 0,
    }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800, color: valueColor ?? topColor, letterSpacing: '-0.03em', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>{sub}</div>}
    </div>
  )
}

function OverviewBarChart({ title, data, barColor, period }: {
  title: string; data: { name: string; amount: number }[]; barColor: string; period: string
}) {
  const { isDark } = useTheme()
  const chartH = Math.max(220, data.length * 28 + 60)
  const tickFill    = isDark ? '#dfe3eb' : '#1e293b'
  const tickWeight  = 500
  const labelFill   = isDark ? '#ffffff' : '#0e1f44'
  const labelWeight = 500
  const badgeBg   = isDark ? 'rgba(46,144,250,0.15)' : '#d4dae6'
  const badgeBdr  = isDark ? '#2e90fa' : '#b8c2d4'
  const badgeClr  = isDark ? '#2e90fa' : '#152e63'
  return (
    <div style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <div style={{ width: 12, height: 12, borderRadius: 0, background: barColor, flexShrink: 0 }} />
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', flex: 1 }}>{title}</span>
        <span style={{
          fontSize: 11, fontWeight: 600, color: badgeClr,
          background: badgeBg, border: `0.5px solid ${badgeBdr}`,
          borderRadius: 0, padding: '3px 10px',
        }}>{period}</span>
      </div>
      <div style={{ height: chartH, background: 'var(--bar-track-bg)', borderRadius: 0, padding: '8px 0' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 72, left: 4, bottom: 4 }}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="name" width={110} tick={{ fill: tickFill, fontSize: 11, fontWeight: tickWeight }} axisLine={false} tickLine={false} />
            <Tooltip formatter={(v) => [dollar(Number(v)), 'Labor Cost']} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 0, fontSize: 12 }} />
            <Bar dataKey="amount" fill={barColor} radius={0} barSize={8}>
              <LabelList dataKey="amount" position="right" formatter={(v: unknown) => dollar(Number(v))} style={{ fill: labelFill, fontSize: 11, fontWeight: labelWeight }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

// ── page: Overview ────────────────────────────────────────────────────────────

function OverviewPage({ employees, earningsRows, laborRows, turnoverRows, localHeadcount, companyTaxTotal }: {
  employees: EmployeeRecord[]; earningsRows: EarningsRecord[]; laborRows: LaborRecord[]
  turnoverRows: TurnoverRecord[]; localHeadcount: number; companyTaxTotal: number
}) {
  const totalEarnings = useMemo(() => earningsRows.reduce((s, r) => s + r.earningsAmount, 0), [earningsRows])

  const newHires = useMemo(() => turnoverRows.filter(t => isNewHire(t.status, t.statusReason)), [turnoverRows])
  const terms    = useMemo(() => turnoverRows.filter(t => isTermination(t.status, t.statusReason)), [turnoverRows])

  // Top/bottom earners
  const earnerMap = useMemo(() => {
    const m = new Map<string, { name: string; total: number }>()
    earningsRows.forEach(r => {
      const k = r.employeeId || r.name
      const e = m.get(k)
      if (e) e.total += r.earningsAmount
      else m.set(k, { name: r.name, total: r.earningsAmount })
    })
    return [...m.values()].filter(e => e.name).sort((a, b) => b.total - a.total)
  }, [earningsRows])

  const top15    = earnerMap.slice(0, 15).map(e => ({ name: shortName(e.name), amount: e.total }))
  const bottom15 = [...earnerMap].reverse().slice(0, 15).map(e => ({ name: shortName(e.name), amount: e.total }))

  // Monthly trend
  const monthlyTrend = useMemo(() => {
    const m: Record<string, number> = {}
    earningsRows.forEach(r => {
      if (!r.checkDate) return
      const key = r.checkDate.slice(0, 7)
      m[key] = (m[key] ?? 0) + r.earningsAmount
    })
    return Object.entries(m).sort().map(([ym, total]) => {
      const [y, mo] = ym.split('-')
      return { month: new Date(+y, +mo - 1).toLocaleString('en-US', { month: 'short', year: '2-digit' }), total }
    })
  }, [earningsRows])

  // Expense donut
  const donutData = useMemo(() => {
    const totals: Record<string, number> = {}
    LABOR_LABELS.forEach(l => { totals[l.key] = 0 })
    laborRows.forEach(r => { LABOR_LABELS.forEach(l => { totals[l.key] += (r[l.key] as number) ?? 0 }) })
    return LABOR_LABELS.map(l => ({ name: l.label, value: totals[l.key], color: l.color })).filter(d => d.value > 0)
  }, [laborRows])

  const [period, setPeriod] = useState('Q1')
  const PERIODS = ['Q1', 'Q2', 'Q3', 'Q4', 'YTD', 'Full Year']
  const { isDark } = useTheme()

  const newHiresTopColor  = isDark ? '#dfe3eb' : '#475569'
  const newHiresValColor  = isDark ? '#dfe3eb' : '#475569'
  const headcountTopColor = isDark ? '#6b7280' : '#374151'
  const topBarColor       = isDark ? '#E24B4A' : '#A32D2D'
  const bottomBarColor    = isDark ? '#EF9F27' : '#0f6b5c'

  const btnInactiveBg  = isDark ? '#0e1f44' : '#d4dae6'
  const btnInactiveClr = isDark ? '#ffffff'  : '#2d3a4f'
  const btnInactiveBdr = isDark ? '1px solid rgba(255,255,255,0.2)' : '1px solid #b8c2d4'
  const badgeBg        = isDark ? 'rgba(255,255,255,0.06)' : '#d4dae6'
  const badgeBdr       = isDark ? 'rgba(255,255,255,0.15)' : '#b8c2d4'
  const badgeClr       = isDark ? '#8fafd4' : '#152e63'

  const getActiveBtnStyle = (p: string) => {
    if (!isDark && (p === 'YTD' || p === 'Full Year')) {
      return { background: 'rgba(133,79,11,0.12)', border: '1px solid #854F0B', color: '#854F0B' }
    }
    return { background: '#152e63', border: isDark ? '1.5px solid #ffffff' : 'none', color: '#ffffff' }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Period selector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {PERIODS.map(p => {
          const isActive = period === p
          const activeStyle = getActiveBtnStyle(p)
          return (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              style={{
                padding: '8px 18px',
                borderRadius: 0,
                background: isActive ? activeStyle.background : btnInactiveBg,
                color:      isActive ? activeStyle.color      : btnInactiveClr,
                border:     isActive ? activeStyle.border     : btnInactiveBdr,
                fontWeight: isActive ? 700 : 400,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >{p}</button>
          )
        })}
        <div style={{ flex: 1 }} />
        <span style={{
          fontSize: 12, fontWeight: 600, color: badgeClr,
          background: badgeBg, border: `1px solid ${badgeBdr}`,
          borderRadius: 0, padding: '5px 14px',
        }}>Q1 2026</span>
      </div>

      {/* KPI row */}
      <div style={{ display: 'flex', gap: 12 }}>
        <OverviewKPICard label="Q1 Labor Cost Total" value={totalEarnings > 0 ? dollar(totalEarnings) : '—'}     sub="All pay types"                                                    topColor="var(--overview-labor-cost)" />
        <OverviewKPICard label="Q1 Company Expense"  value={companyTaxTotal > 0 ? dollar(companyTaxTotal) : '—'} sub="company taxes & expenses"                                         topColor="var(--overview-company-exp)" />
        <OverviewKPICard label="Q1 New Hires"        value={String(newHires.length)}                             sub={`${terms.length} termination${terms.length !== 1 ? 's' : ''}`}  topColor={newHiresTopColor} valueColor={newHiresValColor} />
        <OverviewKPICard label="Total Headcount"     value={localHeadcount > 0 ? String(localHeadcount) : '—'}  sub="Active employees"                                                 topColor={headcountTopColor} />
      </div>

      {/* Charts row 1 */}
      {earningsRows.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <OverviewBarChart title="Q1 Labor Cost by Employee — Top 15"    data={top15}    barColor={topBarColor}    period={period} />
          <OverviewBarChart title="Q1 Labor Cost — Lowest Compensated"    data={bottom15} barColor={bottomBarColor} period={period} />
        </div>
      )}

      {/* Charts row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {monthlyTrend.length > 0 && (
          <ChartCard title="Monthly Labor Cost Trend (Q1)" height={240}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={dollar} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} width={64} />
                <Tooltip formatter={(v) => [dollar(Number(v)), 'Labor Cost']} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 0, fontSize: 12 }} />
                <Line type="monotone" dataKey="total" stroke="var(--accent-earnings)" strokeWidth={2} dot={{ fill: 'var(--accent-earnings)', r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {donutData.length > 0 && (
          <ChartCard title="Expense Type Breakdown" height={240}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={donutData} cx="40%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" paddingAngle={2}>
                  {donutData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip formatter={(v) => [dollar(Number(v)), '']} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 0, fontSize: 12 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)' }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {earningsRows.length === 0 && laborRows.length === 0 && (
          <div style={{ gridColumn: '1 / -1' }}><NoData /></div>
        )}
      </div>
    </div>
  )
}

// ── page: Employees ───────────────────────────────────────────────────────────

function EmployeesPage(_: { employees: EmployeeRecord[] }) {
  const pipeline = useDataPipeline()
  const nav = useNavigate()
  const { deptId } = useParams<{ deptId: string }>()
  const dept = DEPARTMENTS.find(d => String(d.id) === deptId)
  const deptName = dept?.name ?? ''

  // Read raw rows from IDB via pipeline.employeeRaw (original Excel column names).
  // Find the org column dynamically so any column name variation works.
  const { rows, nameKey, idKey, posKey } = useMemo(() => {
    const empty = { rows: [] as Record<string, unknown>[], nameKey: '', idKey: '', posKey: '' }
    const raw = pipeline.employeeRaw
    if (!raw.length) return empty

    const orgKey = Object.keys(raw[0] ?? {}).find(k =>
      k.toLowerCase().includes('organization') && k.includes('1')
    )

    const orgFilterLower = (dept?.orgFilter ?? deptName).toLowerCase()
    const filtered = raw.filter(row =>
      String(row[orgKey ?? ''] ?? '').toLowerCase().includes(orgFilterLower)
    )

    const sampleKeys = Object.keys(filtered[0] ?? raw[0] ?? {})
    const findKey = (...terms: string[]) =>
      terms.reduce<string | undefined>((found, t) =>
        found ?? sampleKeys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '').includes(t.replace(/[^a-z0-9]/g, ''))),
        undefined)

    return {
      rows: [...filtered].sort((a, b) =>
        formatName(String(a[findKey('fullname', 'name') ?? ''] ?? '')).localeCompare(
          formatName(String(b[findKey('fullname', 'name') ?? ''] ?? ''))
        )
      ),
      nameKey: findKey('fullname', 'name') ?? '',
      idKey:   findKey('employeeid', 'empid') ?? '',
      posKey:  findKey('position', 'jobtitle', 'title') ?? '',
    }
  }, [deptName, dept, pipeline.employeeRaw])

  // No employee file uploaded at all — guide user to Files & Data
  if (pipeline.employeeFiles.length === 0) {
    return (
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '40px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
        <div style={{ fontSize: 32, lineHeight: 1 }}>📄</div>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>No Employee Listing uploaded</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 360, lineHeight: 1.6 }}>
          Please upload the Employee Listing file on the Files &amp; Data page to populate this section.
        </div>
        <button
          onClick={() => nav('/', { state: { tab: 'files' } })}
          style={{ marginTop: 4, padding: '9px 22px', borderRadius: 0, background: 'var(--accent-active)', color: '#fff', border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
        >
          Go to Files &amp; Data →
        </button>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Headcount banner */}
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Total Employees:</span>
        <span style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-primary)', letterSpacing: '-0.02em', lineHeight: 1 }}>{rows.length}</span>
        {rows.length === 0 && (
          <span style={{ fontSize: 11, color: 'var(--accent-taxes)', marginLeft: 8 }}>
            — check browser console for [EmpDirect] diagnostic logs
          </span>
        )}
      </div>

      {/* Employee table */}
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px', overflowX: 'auto' }}>
        {rows.length === 0 ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
            No employees matched this department. Check the <span style={{ color: 'var(--accent-info)' }}>[EmpDirect]</span> console logs for the detected column name and values.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <TH>Full Name</TH>
                <TH>Employee ID</TH>
                <TH>Position</TH>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <TD>{formatName(String(row[nameKey] ?? '')) || '—'}</TD>
                  <TD secondary>{String(row[idKey] ?? '') || '—'}</TD>
                  <TD secondary>{String(row[posKey] ?? '') || '—'}</TD>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// ── page: Hires & Terminations ────────────────────────────────────────────────

function HiresPage({ turnoverRows }: { turnoverRows: TurnoverRecord[] }) {
  const newHires = turnoverRows.filter(t => isNewHire(t.status, t.statusReason))
  const terms    = turnoverRows.filter(t => isTermination(t.status, t.statusReason))
  const other    = turnoverRows.filter(t => !isNewHire(t.status, t.statusReason) && !isTermination(t.status, t.statusReason))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', gap: 12 }}>
        <MetricCard label="New Hires"     value={String(newHires.length)} color="var(--accent-primary)" />
        <MetricCard label="Terminations"  value={String(terms.length)}    color="var(--accent-taxes)" />
        <MetricCard label="Other Events"  value={String(other.length)}    color="#6b7280" />
        <MetricCard label="Total Records" value={String(turnoverRows.length)} />
      </div>
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px', overflowX: 'auto' }}>
        <SectionLabel>All Events</SectionLabel>
        {turnoverRows.length === 0 ? <NoData /> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><TH>Name</TH><TH>Status</TH><TH>Reason</TH><TH>Date</TH><TH>Position</TH><TH>Supervisor</TH></tr></thead>
            <tbody>
              {turnoverRows.map((t, i) => (
                <tr key={i} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <TD>{formatName(t.name)}</TD>
                  <td style={{ padding: '7px 12px 7px 0', whiteSpace: 'nowrap' }}>
                    <span style={{
                      fontSize: 11, fontWeight: 500, padding: '2px 8px', borderRadius: 0,
                      color: isNewHire(t.status, t.statusReason) ? 'var(--accent-primary)' : isTermination(t.status, t.statusReason) ? 'var(--accent-taxes)' : 'var(--text-muted)',
                      background: isNewHire(t.status, t.statusReason) ? 'var(--accent-blue-dim)' : isTermination(t.status, t.statusReason) ? 'var(--warning-dim)' : 'var(--btn-subtle)',
                    }}>{t.status || '—'}</span>
                  </td>
                  <TD secondary>{t.statusReason || '—'}</TD>
                  <TD secondary>{t.changeDate || '—'}</TD>
                  <TD secondary>{t.position || '—'}</TD>
                  <TD secondary>{t.supervisor || '—'}</TD>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// ── page: Labor Distribution ─────────────────────────────────────────────────

function parseAmt(v: unknown): number {
  if (v === null || v === undefined || v === '') return 0
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[$,%\s]/g, ''))
  return isNaN(n) ? 0 : n
}

function parseCheckDate(v: unknown): Date | null {
  if (v === null || v === undefined || v === '') return null
  // Excel serial date number (e.g. 46023)
  if (typeof v === 'number' && v > 0) return new Date(Date.UTC(1899, 11, 30) + v * 86400000)
  const s = typeof v === 'string' ? v.trim() : ''
  if (!s) return null
  const d = new Date(s)
  return isNaN(d.getTime()) ? null : d
}

function mKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

function mLabel(key: string): string {
  if (key === 'all') return 'All Months'
  const [y, mo] = key.split('-')
  return new Date(Date.UTC(+y, +mo - 1, 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}

// Shared utility: sum the "Company tax expense amount" column from raw labor rows,
// filtered to a specific department's employees. Used by both Overview and Expense Types pages.
function sumDeptCompanyTaxes(
  laborRaw: Record<string, unknown>[],
  deptEmpIds: Set<string>
): number {
  if (!laborRaw.length) return 0
  const keys = Object.keys(laborRaw[0])
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const findCol = (...terms: string[]) => {
    for (const t of terms) {
      const nt = norm(t)
      const m = keys.find(k => norm(k) === nt) ?? keys.find(k => norm(k).includes(nt) || nt.includes(norm(k)))
      if (m) return m
    }
    return undefined
  }
  const colTaxAmt = findCol('Company tax expense amount', 'Company Tax Expense Amount', 'Tax Amount', 'Company Tax Amount')
  console.log('[Q1 Company Expense] column:', colTaxAmt ?? '(not found)', '| dept emp IDs:', deptEmpIds.size, '| raw rows:', laborRaw.length)
  if (!colTaxAmt) {
    console.warn('[Q1 Company Expense] "Company tax expense amount" column not found. Available columns:', keys)
    return 0
  }
  let total = 0
  for (const r of laborRaw) {
    const empId = String(r['Employee ID'] || '').trim()
    if (deptEmpIds.size > 0 && !deptEmpIds.has(empId)) continue
    const amt = parseAmt(r[colTaxAmt])
    if (amt > 0) total += amt
  }
  console.log('[Q1 Company Expense] dept total:', total)
  return total
}

interface LabEmp {
  name: string
  employeeId: string
  totalEarnings: number
  totalReimb: number
  totalTaxes: number
  earnBreakdown: [string, number][]
  taxBreakdown: [string, number][]
}

function LaborDistributionPage() {
  const pipeline = useDataPipeline()
  const { deptId } = useParams<{ deptId: string }>()
  const nav = useNavigate()
  const dept = DEPARTMENTS.find(d => String(d.id) === deptId)
  const deptName = dept?.name ?? ''

  const [selMonth, setSelMonth] = useState('all')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  // Department employee IDs: built from labor raw data org column (historical),
  // falling back to Employee Listing when the labor file has no org column.
  const deptEmpIds = useMemo(() => {
    const orgFilterLower = (dept?.orgFilter ?? deptName).toLowerCase()
    const deptLower = deptName.toLowerCase().trim()
    const raw = pipeline.laborRaw
    if (raw.length > 0) {
      const keys = Object.keys(raw[0])
      const orgKey = keys.find(k => {
        const kl = k.toLowerCase().replace(/[^a-z0-9]/g, '')
        return (kl.includes('organization') || kl.includes('org') || kl.includes('department')) &&
               (kl.includes('level1') || kl.includes('lvl1') || kl.includes('1'))
      }) ?? keys.find(k => /organization|department/i.test(k))
      if (orgKey) {
        const ids = new Set(
          raw
            .filter(r => { const v = String(r[orgKey] ?? '').toLowerCase(); return v.includes(orgFilterLower) || v.includes(deptLower) })
            .map(r => String(r['Employee ID'] || '').trim())
            .filter(Boolean)
        )
        if (ids.size > 0) {
          console.log(`[Labor] Dept "${deptName}": ${ids.size} historical IDs from labor org column`)
          return ids
        }
      }
    }
    const empRaw = pipeline.employeeRaw
    if (!empRaw.length) return new Set<string>()
    const empKeys = Object.keys(empRaw[0])
    const empOrgKey = empKeys.find(k => k.toLowerCase().includes('organization') && k.includes('1'))
    const filtered = empRaw.filter(r => String(r[empOrgKey ?? ''] ?? '').toLowerCase().includes(orgFilterLower))
    const ids = new Set(filtered.map(r => String(r['Employee ID'] || '').trim()).filter(Boolean))
    console.log(`[Labor] Dept "${deptName}": ${ids.size} IDs from Employee Listing fallback`)
    return ids
  }, [deptName, dept, pipeline.laborRaw, pipeline.employeeRaw])

  // Parse raw labor rows from IDB via pipeline.laborRaw, filter by dept employee IDs, group by month
  const { months, byMonth } = useMemo(() => {
    try {
      const raw = pipeline.laborRaw
      if (!raw.length) return { months: [] as string[], byMonth: new Map<string, LabEmp[]>() }

      const keys = Object.keys(raw[0])
      console.log('[Labor] bfg_labor_raw columns:', keys)
      console.log('[Labor] bfg_labor_raw first row:', JSON.stringify(raw[0]))
      console.log('[Labor] bfg_labor_raw second row:', JSON.stringify(raw[1]))

      // Find columns by flexible name matching (fallback for non-standard headers)
      const fc = (...terms: string[]) => {
        const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
        for (const t of terms) {
          const nt = n(t)
          const m = keys.find(k => n(k) === nt) ?? keys.find(k => n(k).includes(nt) || nt.includes(n(k)))
          if (m) return m
        }
        return undefined
      }

      const colDate     = fc('Check date', 'Check Date', 'Pay Date')
      const colName     = fc('Full name', 'Full Name', 'Employee Name', 'Name')
      const colEarnName = fc('Earning name', 'Earning Name')
      const colEarnAmt  = fc('Earning amounts', 'Earning Amounts', 'Earning Amount')
      const colReimb    = fc('Reimbursements other payment amounts', 'Reimbursements', 'Reimbursement')
      const colTaxName  = fc('Company tax or expense name', 'Tax Name', 'Company Tax')
      const colTaxAmt   = fc('Company tax expense amount', 'Company Tax Expense Amount', 'Tax Amount')

      console.log('[Labor] Column mapping:', { colDate, colName, colEarnName, colEarnAmt, colReimb, colTaxName, colTaxAmt })

      // month → employeeId → aggregated data
      const monthMap = new Map<string, Map<string, { name: string; earnings: Map<string, number>; reimb: number; taxes: Map<string, number> }>>()

      let matched = 0, skippedId = 0, skippedDate = 0
      for (const r of raw) {
        const empId = String(r['Employee ID'] || '').trim()
        if (!empId) { skippedId++; continue }
        if (deptEmpIds.size > 0 && !deptEmpIds.has(empId)) continue
        matched++

        const d = parseCheckDate(colDate ? r[colDate] : null)
        if (!d) { skippedDate++; continue }
        const mk = mKey(d)

        if (!monthMap.has(mk)) monthMap.set(mk, new Map())
        const empMap = monthMap.get(mk)!
        if (!empMap.has(empId)) {
          empMap.set(empId, {
            name: String(r[colName ?? ''] ?? '').trim() || empId,
            earnings: new Map(),
            reimb: 0,
            taxes: new Map(),
          })
        }
        const e = empMap.get(empId)!

        const earnAmt = parseAmt(colEarnAmt ? r[colEarnAmt] : 0)
        if (earnAmt !== 0) {
          const eName = String(r[colEarnName ?? ''] ?? '').trim()
          if (eName) e.earnings.set(eName, (e.earnings.get(eName) ?? 0) + earnAmt)
        }

        const reimbAmt = parseAmt(colReimb ? r[colReimb] : 0)
        if (reimbAmt !== 0) e.reimb += reimbAmt

        const taxAmt = parseAmt(colTaxAmt ? r[colTaxAmt] : 0)
        if (taxAmt !== 0) {
          const tName = String(r[colTaxName ?? ''] ?? '').trim()
          if (tName) e.taxes.set(tName, (e.taxes.get(tName) ?? 0) + taxAmt)
        }
      }
      console.log(`[Labor] Rows matched dept: ${matched}, skipped (no ID): ${skippedId}, skipped (no date): ${skippedDate}`)

      const months = [...monthMap.keys()].sort((a, b) => {
        const [ay, am] = a.split('-').map(Number)
        const [by, bm] = b.split('-').map(Number)
        return ay !== by ? ay - by : am - bm
      })
      const byMonth = new Map<string, LabEmp[]>()
      for (const [mk, empMap] of monthMap) {
        byMonth.set(mk, [...empMap.entries()].map(([empId, e]) => ({
          name: e.name,
          employeeId: empId,
          totalEarnings: [...e.earnings.values()].reduce((s, v) => s + v, 0),
          totalReimb: e.reimb,
          totalTaxes: [...e.taxes.values()].reduce((s, v) => s + v, 0),
          earnBreakdown: [...e.earnings.entries()].sort((a, b) => b[1] - a[1]),
          taxBreakdown:  [...e.taxes.entries()].sort((a, b) => b[1] - a[1]),
        })).sort((a, b) => (b.totalEarnings + b.totalTaxes) - (a.totalEarnings + a.totalTaxes)))
      }
      return { months, byMonth }
    } catch { return { months: [] as string[], byMonth: new Map<string, LabEmp[]>() } }
  }, [deptEmpIds, pipeline.laborRaw])

  // Aggregate all months into a single per-employee view for the "All Months" tab
  const allEmps = useMemo<LabEmp[]>(() => {
    const empMap = new Map<string, {
      name: string; employeeId: string
      totalEarnings: number; totalReimb: number; totalTaxes: number
      earnings: Map<string, number>; taxes: Map<string, number>
    }>()
    for (const emps of byMonth.values()) {
      for (const emp of emps) {
        if (!empMap.has(emp.employeeId)) {
          empMap.set(emp.employeeId, {
            name: emp.name, employeeId: emp.employeeId,
            totalEarnings: 0, totalReimb: 0, totalTaxes: 0,
            earnings: new Map(), taxes: new Map(),
          })
        }
        const agg = empMap.get(emp.employeeId)!
        agg.totalEarnings += emp.totalEarnings
        agg.totalReimb    += emp.totalReimb
        agg.totalTaxes    += emp.totalTaxes
        for (const [n, v] of emp.earnBreakdown) agg.earnings.set(n, (agg.earnings.get(n) ?? 0) + v)
        for (const [n, v] of emp.taxBreakdown)  agg.taxes.set(n, (agg.taxes.get(n) ?? 0) + v)
      }
    }
    return [...empMap.values()].map(e => ({
      name: e.name, employeeId: e.employeeId,
      totalEarnings: e.totalEarnings, totalReimb: e.totalReimb, totalTaxes: e.totalTaxes,
      earnBreakdown: [...e.earnings.entries()].sort((a, b) => b[1] - a[1]) as [string, number][],
      taxBreakdown:  [...e.taxes.entries()].sort((a, b) => b[1] - a[1]) as [string, number][],
    })).sort((a, b) => (b.totalEarnings + b.totalTaxes) - (a.totalEarnings + a.totalTaxes))
  }, [byMonth])

  function toggleEmp(id: string) {
    setExpanded(prev => {
      const s = new Set(prev)
      s.has(id) ? s.delete(id) : s.add(id)
      return s
    })
  }

  // No file uploaded
  if (pipeline.laborFiles.length === 0) {
    return (
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '40px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
        <div style={{ fontSize: 32 }}>📊</div>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>No Labor Cost data uploaded</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 360, lineHeight: 1.6 }}>
          Upload the Labor Cost file on the Files &amp; Data page to populate this section.
        </div>
        <button onClick={() => nav('/', { state: { tab: 'files' } })} style={{ marginTop: 4, padding: '9px 22px', borderRadius: 0, background: 'var(--accent-active)', color: '#fff', border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          Go to Files &amp; Data →
        </button>
      </div>
    )
  }

  const curEmps   = selMonth === 'all' ? allEmps : (byMonth.get(selMonth) ?? [])
  const deptEarns = curEmps.reduce((s, e) => s + e.totalEarnings, 0)
  const deptReimb = curEmps.reduce((s, e) => s + e.totalReimb, 0)
  const deptTaxes = curEmps.reduce((s, e) => s + e.totalTaxes, 0)
  const deptGrand = deptEarns + deptReimb + deptTaxes

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Month selector tabs — All Months first, then calendar order */}
      {months.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(['all', ...months] as string[]).map(mk => (
            <button
              key={mk}
              onClick={() => { setSelMonth(mk); setExpanded(new Set()) }}
              style={{
                padding: '7px 16px', borderRadius: 0, cursor: 'pointer', fontSize: 12,
                border: `1px solid ${mk === selMonth ? 'var(--accent-active)' : 'var(--border-color)'}`,
                background: mk === selMonth ? 'var(--bg-card-hover)' : 'transparent',
                color: mk === selMonth ? 'var(--accent-primary)' : 'var(--text-muted)',
                fontWeight: mk === selMonth ? 600 : 400,
              }}
            >
              {mLabel(mk)}
            </button>
          ))}
        </div>
      )}

      {/* Department summary cards */}
      {curEmps.length > 0 && (
        <>
          <div>
            <SectionLabel>
              {mLabel(selMonth)} — Department Summary ({curEmps.length} employee{curEmps.length !== 1 ? 's' : ''})
            </SectionLabel>
            <div style={{ display: 'flex', gap: 12 }}>
              <MetricCard label="Grand Total"      value={currency(deptGrand)}                              color="var(--color-silver)" />
              <MetricCard label="Total Labor Cost" value={currency(deptEarns)}                              color="var(--color-labor)" />
              <MetricCard label="Company Taxes"    value={currency(deptTaxes)}                              color="var(--color-taxes)" />
              <MetricCard label="Reimbursements"   value={deptReimb > 0 ? currency(deptReimb) : '—'}       color="var(--accent-info)" />
            </div>
          </div>

          {/* Per-employee table with expandable detail rows */}
          <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px', overflowX: 'auto' }}>
            <SectionLabel>Per-Employee Breakdown — click a row to expand</SectionLabel>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 680 }}>
              <thead>
                <tr>
                  <TH>Employee</TH>
                  <TH right color="var(--color-labor)">Labor Cost</TH>
                  <TH right color="var(--color-reimb)">Reimb.</TH>
                  <TH right color="var(--color-taxes)">Co. Taxes</TH>
                  <TH right color="var(--color-silver)">Total</TH>
                  <th style={{ width: 32 }} />
                </tr>
              </thead>
              <tbody>
                {curEmps.flatMap(emp => {
                  const total  = emp.totalEarnings + emp.totalReimb + emp.totalTaxes
                  const isExp  = expanded.has(emp.employeeId)
                  return [
                    <tr
                      key={emp.employeeId}
                      onClick={() => toggleEmp(emp.employeeId)}
                      style={{ borderTop: '1px solid var(--border-subtle)', cursor: 'pointer' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--table-row-hover)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <TD>{formatName(emp.name)}</TD>
                      <td style={{ padding: '7px 12px 7px 0', textAlign: 'right', color: 'var(--color-labor)',  fontSize: 12, whiteSpace: 'nowrap' }}>{currency(emp.totalEarnings)}</td>
                      <TD right muted>{emp.totalReimb > 0 ? currency(emp.totalReimb) : '—'}</TD>
                      <td style={{ padding: '7px 12px 7px 0', textAlign: 'right', color: 'var(--color-taxes)',  fontSize: 12, whiteSpace: 'nowrap' }}>{currency(emp.totalTaxes)}</td>
                      <td style={{ padding: '7px 0',          textAlign: 'right', color: 'var(--color-silver)',  fontSize: 12, whiteSpace: 'nowrap', fontWeight: 700 }}>{currency(total)}</td>
                      <td style={{ padding: '7px 0 7px 8px',  textAlign: 'center', color: 'var(--text-muted)', fontSize: 10 }}>{isExp ? '▲' : '▼'}</td>
                    </tr>,
                    ...(isExp ? [
                      <tr key={`${emp.employeeId}-d`} style={{ background: 'var(--row-detail-bg)', borderTop: '1px solid var(--border-faint)' }}>
                        <td colSpan={6} style={{ padding: '14px 16px 18px 28px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: emp.earnBreakdown.length > 0 && emp.taxBreakdown.length > 0 ? '1fr 1fr' : '1fr', gap: 24, maxWidth: 720 }}>
                            {emp.earnBreakdown.length > 0 && (
                              <div>
                                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Labor Cost Breakdown</div>
                                {emp.earnBreakdown.map(([name, amt]) => (
                                  <div key={name} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid var(--border-faint)' }}>
                                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{name}</span>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-labor)' }}>{currency(amt)}</span>
                                  </div>
                                ))}
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0 0', marginTop: 2 }}>
                                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>Subtotal</span>
                                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-labor)' }}>{currency(emp.totalEarnings)}</span>
                                </div>
                              </div>
                            )}
                            {emp.taxBreakdown.length > 0 && (
                              <div>
                                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Company Tax &amp; Expense Breakdown</div>
                                {emp.taxBreakdown.map(([name, amt]) => (
                                  <div key={name} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid var(--border-faint)' }}>
                                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{name}</span>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-taxes)' }}>{currency(amt)}</span>
                                  </div>
                                ))}
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0 0', marginTop: 2 }}>
                                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>Subtotal</span>
                                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-taxes)' }}>{currency(emp.totalTaxes)}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>,
                    ] : []),
                  ]
                })}
                <tr style={{ borderTop: '2px solid var(--color-silver)' }}>
                  <td style={{ padding: '9px 12px 9px 0', fontSize: 12, fontWeight: 700, color: 'var(--color-silver)' }}>Dept. Total</td>
                  <td style={{ padding: '9px 0', textAlign: 'right', fontSize: 12, fontWeight: 700, color: 'var(--color-labor)' }}>{currency(deptEarns)}</td>
                  <td style={{ padding: '9px 0', textAlign: 'right', fontSize: 12, fontWeight: 700, color: 'var(--accent-info)' }}>{deptReimb > 0 ? currency(deptReimb) : '—'}</td>
                  <td style={{ padding: '9px 0', textAlign: 'right', fontSize: 12, fontWeight: 700, color: 'var(--color-taxes)' }}>{currency(deptTaxes)}</td>
                  <td style={{ padding: '9px 0', textAlign: 'right', fontSize: 12, fontWeight: 700, color: 'var(--color-silver)' }}>{currency(deptGrand)}</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      {curEmps.length === 0 && months.length > 0 && (
        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
          No records for {mLabel(selMonth)}. Select another month.
        </div>
      )}

      {months.length === 0 && (
        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
          No matching labor records found. Verify that Employee IDs in the Labor Cost file match those in the Employee Listing.
        </div>
      )}
    </div>
  )
}

// ── page: Employee Wages ──────────────────────────────────────────────────────

function WagesPage({ earningsRows }: { earningsRows: EarningsRecord[] }) {
  const rows = useMemo(() => {
    const m = new Map<string, { name: string; salary: number; hourly: number; ot: number; blended: number; double: number; total: number }>()
    earningsRows.forEach(r => {
      const k = r.employeeId || r.name
      if (!m.has(k)) m.set(k, { name: r.name, salary: 0, hourly: 0, ot: 0, blended: 0, double: 0, total: 0 })
      const e = m.get(k)!
      const amt = r.earningsAmount
      if (r.payItemName === 'Regular Salary Earn')  { e.salary  += amt; e.total += amt }
      else if (r.payItemName === 'Regular Hourly Earn') { e.hourly += amt; e.total += amt }
      else if (r.payItemName === 'Overtime Earn')   { e.ot      += amt; e.total += amt }
      else if (r.payItemName === 'Blended OT AMT')  { e.blended += amt; e.total += amt }
      else if (r.payItemName === 'Double Time CA')  { e.double  += amt; e.total += amt }
      else { e.total += amt }
    })
    return [...m.values()].sort((a, b) => b.total - a.total)
  }, [earningsRows])

  const totals = useMemo(() => rows.reduce((s, r) => ({
    salary: s.salary + r.salary, hourly: s.hourly + r.hourly, ot: s.ot + r.ot,
    blended: s.blended + r.blended, double: s.double + r.double, total: s.total + r.total,
  }), { salary: 0, hourly: 0, ot: 0, blended: 0, double: 0, total: 0 }), [rows])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', gap: 12 }}>
        <MetricCard label="Regular Salary"   value={totals.salary  > 0 ? dollar(totals.salary)  : '—'} color="var(--color-silver)" />
        <MetricCard label="Regular Hourly"   value={totals.hourly  > 0 ? dollar(totals.hourly)  : '—'} color="var(--color-taxes)" />
        <MetricCard label="Overtime"         value={totals.ot      > 0 ? dollar(totals.ot)      : '—'} color="var(--color-labor)" />
        <MetricCard label="Blended OT + DT"  value={(totals.blended + totals.double) > 0 ? dollar(totals.blended + totals.double) : '—'} color="#2e90fa" />
      </div>
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px', overflowX: 'auto' }}>
        <SectionLabel>Wages by Employee</SectionLabel>
        {rows.length === 0 ? <NoData /> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <TH>Employee</TH>
                <TH right color="var(--color-silver)">Regular Salary</TH><TH right color="var(--color-taxes)">Regular Hourly</TH>
                <TH right color="var(--color-labor)">Overtime</TH><TH right color="#2e90fa">Blended OT</TH><TH right color="#2e90fa">Double Time</TH>
                <TH right color="var(--color-silver)">Total</TH>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <TD>{formatName(r.name)}</TD>
                  <TD right muted>{r.salary > 0 ? dollar(r.salary) : '—'}</TD>
                  <TD right muted>{r.hourly > 0 ? dollar(r.hourly) : '—'}</TD>
                  <TD right muted>{r.ot > 0 ? dollar(r.ot) : '—'}</TD>
                  <TD right muted>{r.blended > 0 ? dollar(r.blended) : '—'}</TD>
                  <TD right muted>{r.double > 0 ? dollar(r.double) : '—'}</TD>
                  <td style={{ padding: '7px 0', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)', fontSize: 12 }}>{dollar(r.total)}</td>
                </tr>
              ))}
              <tr style={{ borderTop: '2px solid var(--border-color)' }}>
                <td style={{ padding: '9px 12px 9px 0', fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>Total</td>
                {([totals.salary, totals.hourly, totals.ot, totals.blended, totals.double] as number[]).map((v, i) => (
                  <td key={i} style={{ padding: '9px 12px 9px 0', textAlign: 'right', fontSize: 12, fontWeight: 700, color: 'var(--accent-info)' }}>{v > 0 ? dollar(v) : '—'}</td>
                ))}
                <td style={{ padding: '9px 0', textAlign: 'right', fontSize: 12, fontWeight: 700, color: 'var(--accent-info)' }}>{dollar(totals.total)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// ── page: Expense Types ───────────────────────────────────────────────────────

interface ExpEmpData {
  name: string; empId: string
  totalEarnings: number; totalTaxes: number; totalReimb: number
  earnBreakdown: [string, number][]; taxBreakdown: [string, number][]
}
interface ExpMonthData {
  earnings: Map<string, number>
  taxes:    Map<string, number>
  reimb:    number
  byEmp:    Map<string, { name: string; earnings: Map<string, number>; taxes: Map<string, number>; reimb: number }>
}

function emptyExpMonth(): ExpMonthData {
  return { earnings: new Map(), taxes: new Map(), reimb: 0, byEmp: new Map() }
}

function ExpensesPage(_: { laborRows: LaborRecord[] }) {
  const pipeline = useDataPipeline()
  const { deptId } = useParams<{ deptId: string }>()
  const nav = useNavigate()
  const dept = DEPARTMENTS.find(d => String(d.id) === deptId)
  const deptName = dept?.name ?? ''

  const [selMonth, setSelMonth] = useState('all')
  const [expandedEmp, setExpandedEmp] = useState<Set<string>>(new Set())
  const { isDark } = useTheme()
  const laborColor       = isDark ? '#E24B4A' : '#A32D2D'
  const taxColor         = isDark ? '#EF9F27' : 'var(--accent-taxes)'
  const grandColor       = isDark ? '#dfe3eb' : 'var(--text-primary)'
  const subtotalLblColor = isDark ? '#8fafd4' : 'var(--text-primary)'

  const deptEmpIds = useMemo(() => {
    const orgFilterLower = (dept?.orgFilter ?? deptName).toLowerCase()
    const deptLower = deptName.toLowerCase().trim()
    const raw = pipeline.laborRaw
    if (raw.length > 0) {
      const keys = Object.keys(raw[0])
      const orgKey = keys.find(k => {
        const kl = k.toLowerCase().replace(/[^a-z0-9]/g, '')
        return (kl.includes('organization') || kl.includes('org') || kl.includes('department')) &&
               (kl.includes('level1') || kl.includes('lvl1') || kl.includes('1'))
      }) ?? keys.find(k => /organization|department/i.test(k))
      if (orgKey) {
        const ids = new Set(
          raw
            .filter(r => { const v = String(r[orgKey] ?? '').toLowerCase(); return v.includes(orgFilterLower) || v.includes(deptLower) })
            .map(r => String(r['Employee ID'] || '').trim())
            .filter(Boolean)
        )
        if (ids.size > 0) return ids
      }
    }
    const empRaw = pipeline.employeeRaw
    if (!empRaw.length) return new Set<string>()
    const empKeys = Object.keys(empRaw[0])
    const empOrgKey = empKeys.find(k => k.toLowerCase().includes('organization') && k.includes('1'))
    const filtered = empRaw.filter(r => String(r[empOrgKey ?? ''] ?? '').toLowerCase().includes(orgFilterLower))
    return new Set(filtered.map(r => String(r['Employee ID'] || '').trim()).filter(Boolean))
  }, [deptName, dept, pipeline.laborRaw, pipeline.employeeRaw])

  const { months, byMonth } = useMemo(() => {
    try {
      const raw = pipeline.laborRaw
      if (!raw.length) return { months: [] as string[], byMonth: new Map<string, ExpMonthData>() }

      const keys = Object.keys(raw[0])
      const fc = (...terms: string[]) => {
        const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
        for (const t of terms) {
          const nt = n(t)
          const m = keys.find(k => n(k) === nt) ?? keys.find(k => n(k).includes(nt) || nt.includes(n(k)))
          if (m) return m
        }
        return undefined
      }

      const colDate     = fc('Check date', 'Check Date', 'Pay Date')
      const colEmpName  = fc('Full name', 'Full Name', 'Employee Name', 'Name')
      const colEarnName = fc('Earning name', 'Earning Name')
      const colEarnAmt  = fc('Earning amounts', 'Earning Amounts', 'Earning Amount')
      const colReimb    = fc('Reimbursements other payment amounts', 'Reimbursements', 'Reimbursement')
      const colTaxName  = fc('Company tax or expense name', 'Tax Name', 'Company Tax')
      const colTaxAmt   = fc('Company tax expense amount', 'Company Tax Expense Amount', 'Tax Amount')

      const monthMap = new Map<string, ExpMonthData>()

      for (const r of raw) {
        const empId = String(r['Employee ID'] || '').trim()
        if (!empId) continue
        if (deptEmpIds.size > 0 && !deptEmpIds.has(empId)) continue

        const d = parseCheckDate(colDate ? r[colDate] : null)
        if (!d) continue
        const mk = mKey(d)

        if (!monthMap.has(mk)) monthMap.set(mk, emptyExpMonth())
        const mo = monthMap.get(mk)!

        if (!mo.byEmp.has(empId)) {
          mo.byEmp.set(empId, {
            name: String(r[colEmpName ?? ''] ?? '').trim() || empId,
            earnings: new Map(), taxes: new Map(), reimb: 0,
          })
        }
        const emp = mo.byEmp.get(empId)!

        const earnAmt = parseAmt(colEarnAmt ? r[colEarnAmt] : 0)
        if (earnAmt !== 0) {
          const eName = String(r[colEarnName ?? ''] ?? '').trim()
          if (eName) {
            mo.earnings.set(eName, (mo.earnings.get(eName) ?? 0) + earnAmt)
            emp.earnings.set(eName, (emp.earnings.get(eName) ?? 0) + earnAmt)
          }
        }

        const reimbAmt = parseAmt(colReimb ? r[colReimb] : 0)
        if (reimbAmt !== 0) { mo.reimb += reimbAmt; emp.reimb += reimbAmt }

        const taxAmt = parseAmt(colTaxAmt ? r[colTaxAmt] : 0)
        if (taxAmt !== 0) {
          const tName = String(r[colTaxName ?? ''] ?? '').trim()
          if (tName) {
            mo.taxes.set(tName, (mo.taxes.get(tName) ?? 0) + taxAmt)
            emp.taxes.set(tName, (emp.taxes.get(tName) ?? 0) + taxAmt)
          }
        }
      }

      const months = [...monthMap.keys()].sort((a, b) => {
        const [ay, am] = a.split('-').map(Number)
        const [by, bm] = b.split('-').map(Number)
        return ay !== by ? ay - by : am - bm
      })
      return { months, byMonth: monthMap }
    } catch { return { months: [] as string[], byMonth: new Map<string, ExpMonthData>() } }
  }, [deptEmpIds, pipeline.laborRaw])

  const allData = useMemo<ExpMonthData>(() => {
    const agg = emptyExpMonth()
    for (const mo of byMonth.values()) {
      for (const [n, v] of mo.earnings) agg.earnings.set(n, (agg.earnings.get(n) ?? 0) + v)
      for (const [n, v] of mo.taxes)    agg.taxes.set(n, (agg.taxes.get(n) ?? 0) + v)
      agg.reimb += mo.reimb
      for (const [empId, e] of mo.byEmp) {
        if (!agg.byEmp.has(empId)) agg.byEmp.set(empId, { name: e.name, earnings: new Map(), taxes: new Map(), reimb: 0 })
        const ae = agg.byEmp.get(empId)!
        ae.reimb += e.reimb
        for (const [n, v] of e.earnings) ae.earnings.set(n, (ae.earnings.get(n) ?? 0) + v)
        for (const [n, v] of e.taxes)    ae.taxes.set(n, (ae.taxes.get(n) ?? 0) + v)
      }
    }
    return agg
  }, [byMonth])

  const curData = selMonth === 'all' ? allData : (byMonth.get(selMonth) ?? allData)

  const earnRows  = [...curData.earnings.entries()].sort((a, b) => b[1] - a[1])
  const taxRows   = [...curData.taxes.entries()].sort((a, b) => b[1] - a[1])
  const earnTotal = earnRows.reduce((s, [, v]) => s + v, 0)
  const taxTotal  = taxRows.reduce((s, [, v]) => s + v, 0)
  const grandTotal = earnTotal + taxTotal + curData.reimb

  const empRows = useMemo<ExpEmpData[]>(() => (
    [...curData.byEmp.entries()].map(([empId, e]) => ({
      name: e.name, empId,
      totalEarnings: [...e.earnings.values()].reduce((s, v) => s + v, 0),
      totalTaxes:    [...e.taxes.values()].reduce((s, v) => s + v, 0),
      totalReimb:    e.reimb,
      earnBreakdown: [...e.earnings.entries()].sort((a, b) => b[1] - a[1]) as [string, number][],
      taxBreakdown:  [...e.taxes.entries()].sort((a, b) => b[1] - a[1]) as [string, number][],
    })).sort((a, b) => (b.totalEarnings + b.totalTaxes + b.totalReimb) - (a.totalEarnings + a.totalTaxes + a.totalReimb))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [curData])

  function toggleEmp(id: string) {
    setExpandedEmp(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s })
  }

  // ── empty states ─────────────────────────────────────────────────────────────

  if (pipeline.laborFiles.length === 0) {
    return (
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '40px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
        <div style={{ fontSize: 32 }}>💼</div>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>No Labor Cost data uploaded</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 360, lineHeight: 1.6 }}>
          Upload the Labor Cost file on the Files &amp; Data page to populate this section.
        </div>
        <button onClick={() => nav('/', { state: { tab: 'files' } })} style={{ marginTop: 4, padding: '9px 22px', borderRadius: 0, background: 'var(--accent-active)', color: '#fff', border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          Go to Files &amp; Data →
        </button>
      </div>
    )
  }

  if (months.length === 0) {
    return (
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '40px 32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
        No matching records found for {deptName}. Make sure both the Employee Listing and Labor Cost files are uploaded.
      </div>
    )
  }

  // ── render ────────────────────────────────────────────────────────────────────

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Month tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {(['all', ...months] as string[]).map(mk => (
          <button key={mk} onClick={() => { setSelMonth(mk); setExpandedEmp(new Set()) }}
            style={{
              padding: '7px 16px', borderRadius: 0, cursor: 'pointer', fontSize: 12,
              border:      `1px solid ${mk === selMonth ? 'var(--accent-active)' : 'var(--border-color)'}`,
              background:  mk === selMonth ? 'var(--bg-card-hover)' : 'transparent',
              color:       mk === selMonth ? 'var(--accent-primary)' : 'var(--text-secondary)',
              fontWeight:  mk === selMonth ? 600 : 400,
            }}>
            {mLabel(mk)}
          </button>
        ))}
      </div>

      {/* Grand total + summary cards */}
      <div style={{ display: 'flex', gap: 12 }}>
        <MetricCard label="Grand Total"         value={currency(grandTotal)}               color={grandColor} />
        <MetricCard label="Total Labor Cost"     value={currency(earnTotal)}                color={laborColor} sub={`${earnRows.length} type${earnRows.length !== 1 ? 's' : ''}`} />
        <MetricCard label="Co. Taxes & Expenses" value={currency(taxTotal + curData.reimb)} color={taxColor} sub={`${taxRows.length} type${taxRows.length !== 1 ? 's' : ''}${curData.reimb > 0 ? ' + reimb' : ''}`} />
        <MetricCard label="Employees"           value={String(empRows.length)}             color="var(--accent-info)" />
      </div>

      {/* Breakdown tables */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

        {/* Earnings Breakdown */}
        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px', overflowX: 'auto' }}>
          <SectionLabel>Labor Cost Breakdown</SectionLabel>
          {earnRows.length === 0 ? <NoData /> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr>
                  <TH>Earning Name</TH>
                  <TH right color={laborColor}>Amount</TH>
                </tr>
              </thead>
              <tbody>
                {earnRows.map(([name, amt]) => (
                  <tr key={name} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                    <TD>{name}</TD>
                    <td style={{ padding: '7px 0', textAlign: 'right', color: laborColor, fontSize: 12, whiteSpace: 'nowrap' }}>{currency(amt)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '2px solid var(--border-color)' }}>
                  <td style={{ padding: '10px 12px 10px 0', fontSize: 12, fontWeight: 700, color: subtotalLblColor }}>Subtotal</td>
                  <td style={{ padding: '10px 0', textAlign: 'right', fontSize: 13, fontWeight: 800, color: laborColor }}>{currency(earnTotal)}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>

        {/* Company Tax & Expense Breakdown */}
        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px', overflowX: 'auto' }}>
          <SectionLabel>Company Tax &amp; Expense Breakdown</SectionLabel>
          {taxRows.length === 0 && curData.reimb === 0 ? <NoData /> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr>
                  <TH>Tax / Expense Name</TH>
                  <TH right color={taxColor}>Amount</TH>
                </tr>
              </thead>
              <tbody>
                {taxRows.map(([name, amt]) => (
                  <tr key={name} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                    <TD>{name}</TD>
                    <td style={{ padding: '7px 0', textAlign: 'right', color: taxColor, fontSize: 12, whiteSpace: 'nowrap' }}>{currency(amt)}</td>
                  </tr>
                ))}
                {curData.reimb > 0 && (
                  <tr style={{ borderTop: '1px solid var(--border-subtle)' }}>
                    <TD>Reimbursements</TD>
                    <td style={{ padding: '7px 0', textAlign: 'right', color: 'var(--accent-info)', fontSize: 12, whiteSpace: 'nowrap' }}>{currency(curData.reimb)}</td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '2px solid var(--border-color)' }}>
                  <td style={{ padding: '10px 12px 10px 0', fontSize: 12, fontWeight: 700, color: subtotalLblColor }}>Subtotal</td>
                  <td style={{ padding: '10px 0', textAlign: 'right', fontSize: 13, fontWeight: 800, color: taxColor }}>{currency(taxTotal + curData.reimb)}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>

      {/* Per-employee breakdown */}
      {empRows.length > 0 && (
        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px', overflowX: 'auto' }}>
          <SectionLabel>Per-Employee Breakdown — click a row to expand</SectionLabel>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640, fontSize: 12 }}>
            <thead>
              <tr>
                <TH>Employee</TH>
                <TH right color="var(--color-labor)">Labor Cost</TH>
                <TH right color="var(--color-taxes)">Co. Taxes</TH>
                <TH right color="var(--color-reimb)">Reimb.</TH>
                <TH right color="var(--color-silver)">Total</TH>
                <th style={{ width: 32 }} />
              </tr>
            </thead>
            <tbody>
              {empRows.flatMap(emp => {
                const total = emp.totalEarnings + emp.totalTaxes + emp.totalReimb
                const isExp = expandedEmp.has(emp.empId)
                return [
                  <tr
                    key={emp.empId}
                    onClick={() => toggleEmp(emp.empId)}
                    style={{ borderTop: '1px solid var(--border-subtle)', cursor: 'pointer' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--table-row-hover)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <TD>{formatName(emp.name)}</TD>
                    <td style={{ padding: '7px 12px 7px 0', textAlign: 'right', color: laborColor, fontSize: 12, whiteSpace: 'nowrap' }}>{currency(emp.totalEarnings)}</td>
                    <td style={{ padding: '7px 12px 7px 0', textAlign: 'right', color: taxColor, fontSize: 12, whiteSpace: 'nowrap' }}>{currency(emp.totalTaxes)}</td>
                    <TD right muted>{emp.totalReimb > 0 ? currency(emp.totalReimb) : '—'}</TD>
                    <td style={{ padding: '7px 0', textAlign: 'right', color: 'var(--text-primary)', fontSize: 12, whiteSpace: 'nowrap', fontWeight: 700 }}>{currency(total)}</td>
                    <td style={{ padding: '7px 0 7px 8px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 10 }}>{isExp ? '▲' : '▼'}</td>
                  </tr>,
                  ...(isExp ? [
                    <tr key={`${emp.empId}-d`} style={{ background: 'var(--row-detail-bg)', borderTop: '1px solid var(--border-faint)' }}>
                      <td colSpan={6} style={{ padding: '14px 16px 18px 28px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: emp.earnBreakdown.length > 0 && emp.taxBreakdown.length > 0 ? '1fr 1fr' : '1fr', gap: 24, maxWidth: 720 }}>
                          {emp.earnBreakdown.length > 0 && (
                            <div>
                              <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Labor Cost</div>
                              {emp.earnBreakdown.map(([name, amt]) => (
                                <div key={name} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                                  <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{name}</span>
                                  <span style={{ fontSize: 11, color: laborColor, fontWeight: 500 }}>{currency(amt)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {(emp.taxBreakdown.length > 0 || emp.totalReimb > 0) && (
                            <div>
                              <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Taxes &amp; Expenses</div>
                              {emp.taxBreakdown.map(([name, amt]) => (
                                <div key={name} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                                  <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{name}</span>
                                  <span style={{ fontSize: 11, color: taxColor, fontWeight: 500 }}>{currency(amt)}</span>
                                </div>
                              ))}
                              {emp.totalReimb > 0 && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                                  <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Reimbursements</span>
                                  <span style={{ fontSize: 11, color: 'var(--accent-info)', fontWeight: 500 }}>{currency(emp.totalReimb)}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>,
                  ] : []),
                ]
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── page: Subscriptions ───────────────────────────────────────────────────────

function SubscriptionsPage({ laborRows }: { laborRows: LaborRecord[] }) {
  const rows = useMemo(() => {
    const m = new Map<string, { name: string; expenses: number; nec1099: number; total: number }>()
    laborRows.forEach(r => {
      const k = r.employeeId || r.name
      if (!m.has(k)) m.set(k, { name: r.name, expenses: 0, nec1099: 0, total: 0 })
      const e = m.get(k)!
      e.expenses += r.expenses ?? 0
      e.nec1099  += r.nec1099  ?? 0
      e.total    += (r.expenses ?? 0) + (r.nec1099 ?? 0)
    })
    return [...m.values()].filter(r => r.total > 0).sort((a, b) => b.total - a.total)
  }, [laborRows])

  const totals = rows.reduce((s, r) => ({ expenses: s.expenses + r.expenses, nec1099: s.nec1099 + r.nec1099, total: s.total + r.total }), { expenses: 0, nec1099: 0, total: 0 })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ padding: '12px 16px', background: 'var(--accent-blue-dim)', border: '1px solid var(--accent-blue-border)', borderRadius: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Subscriptions and tool costs are derived from the <span style={{ color: 'var(--accent-info)' }}>Expenses</span> and <span style={{ color: 'var(--accent-info)' }}>1099-NEC</span> columns in the labor distribution file.
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        <MetricCard label="Total Expenses" value={totals.expenses > 0 ? dollar(totals.expenses) : '—'} color="var(--accent-taxes)" />
        <MetricCard label="1099-NEC"       value={totals.nec1099  > 0 ? dollar(totals.nec1099)  : '—'} color="var(--accent-purple)" />
        <MetricCard label="Combined Total" value={totals.total    > 0 ? dollar(totals.total)    : '—'} color="var(--text-primary)" />
      </div>
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px', overflowX: 'auto' }}>
        <SectionLabel>Per-Employee Detail</SectionLabel>
        {rows.length === 0 ? <NoData /> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><TH>Employee</TH><TH right>Expenses</TH><TH right>1099-NEC</TH><TH right>Total</TH></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <TD>{formatName(r.name)}</TD>
                  <TD right muted>{r.expenses > 0 ? dollar(r.expenses) : '—'}</TD>
                  <TD right muted>{r.nec1099  > 0 ? dollar(r.nec1099)  : '—'}</TD>
                  <td style={{ padding: '7px 0', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)', fontSize: 12 }}>{dollar(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// ── page: Hours ───────────────────────────────────────────────────────────────

function HoursPage({ earningsRows }: { earningsRows: EarningsRecord[] }) {
  const rows = useMemo(() => {
    const m = new Map<string, { name: string; total: number; [k: string]: number | string }>()
    earningsRows.forEach(r => {
      if (r.earningsHours <= 0) return
      const k = r.employeeId || r.name
      if (!m.has(k)) m.set(k, { name: r.name, total: 0 })
      const e = m.get(k)!
      const item = r.payItemName || 'Other'
      e[item] = (Number(e[item] ?? 0)) + r.earningsHours
      e.total += r.earningsHours
    })
    return [...m.values()].sort((a, b) => b.total - a.total)
  }, [earningsRows])

  const payItems = useMemo(() => {
    const s = new Set<string>()
    earningsRows.forEach(r => { if (r.earningsHours > 0 && r.payItemName) s.add(r.payItemName) })
    return [...s]
  }, [earningsRows])

  const totalHours = rows.reduce((s, r) => s + r.total, 0)

  // OT detection: matches 'Overtime Earn', 'Blended OT AMT', or any name containing
  // 'overtime' or standalone 'OT' (word boundary prevents matching 'PTO').
  const isOTItem = (name: string) => /\bOT\b|overtime/i.test(name)

  const { totalOTHours, topOTEmployee } = useMemo(() => {
    const empOT = new Map<string, { name: string; hours: number }>()
    let tot = 0
    earningsRows.forEach(r => {
      if (!isOTItem(r.payItemName)) return
      const k = r.employeeId || r.name
      if (!empOT.has(k)) empOT.set(k, { name: r.name, hours: 0 })
      empOT.get(k)!.hours += r.earningsHours
      tot += r.earningsHours
    })
    const top = [...empOT.values()].sort((a, b) => b.hours - a.hours)[0] ?? null
    return { totalOTHours: tot, topOTEmployee: top }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [earningsRows])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', gap: 12 }}>
        <MetricCard label="Total Hours"         value={totalHours > 0 ? totalHours.toFixed(1) : '—'} color="var(--accent-info)" />
        <MetricCard label="Total Overtime Hours" value={totalOTHours > 0 ? totalOTHours.toFixed(1) : '—'} color="var(--accent-taxes)" />
        <MetricCard
          label="Highest Overtime"
          value={topOTEmployee ? formatName(topOTEmployee.name) : 'None'}
          sub={topOTEmployee ? `${topOTEmployee.hours.toFixed(1)} hrs` : undefined}
          color="var(--color-silver)"
        />
      </div>
      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px', overflowX: 'auto' }}>
        <SectionLabel>Hours by Employee</SectionLabel>
        {rows.length === 0 ? <NoData /> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <TH>Employee</TH>
                {payItems.map(p => <TH key={p} right>{p}</TH>)}
                <TH right>Total Hours</TH>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <TD>{formatName(r.name)}</TD>
                  {payItems.map(p => <TD key={p} right muted>{r[p] ? Number(r[p]).toFixed(1) : '—'}</TD>)}
                  <td style={{ padding: '7px 0', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)', fontSize: 12 }}>{r.total.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// ── page: Overtime ────────────────────────────────────────────────────────────

function OvertimePage({ earningsRows }: { earningsRows: EarningsRecord[] }) {
  const { isDark } = useTheme()
  const otHoursColor  = isDark ? 'var(--accent-taxes)' : '#A32D2D'
  const otPctColor    = isDark ? '#2e90fa'              : '#1a5c2e'

  const otRows = useMemo(() =>
    earningsRows.filter(r => r.payItemName === 'Overtime Earn' || r.payItemName === 'Blended OT AMT'),
  [earningsRows])

  const byEmployee = useMemo(() => {
    const m = new Map<string, { name: string; hours: number; amount: number }>()
    otRows.forEach(r => {
      const k = r.employeeId || r.name
      if (!m.has(k)) m.set(k, { name: r.name, hours: 0, amount: 0 })
      const e = m.get(k)!
      e.hours  += r.earningsHours
      e.amount += r.earningsAmount
    })
    return [...m.values()].sort((a, b) => b.amount - a.amount)
  }, [otRows])

  const totalOTHours  = otRows.reduce((s, r) => s + r.earningsHours, 0)
  const totalOTAmount = otRows.reduce((s, r) => s + r.earningsAmount, 0)
  const totalAmount   = earningsRows.reduce((s, r) => s + r.earningsAmount, 0)
  const otPct = totalAmount > 0 ? ((totalOTAmount / totalAmount) * 100).toFixed(1) : '0'
  const chartData = byEmployee.slice(0, 15).map(e => ({ name: shortName(e.name), amount: e.amount }))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', gap: 12 }}>
        <MetricCard label="Total OT Hours"  value={totalOTHours  > 0 ? totalOTHours.toFixed(1)  : '—'} color={otHoursColor} />
        <MetricCard label="Total OT Amount" value={totalOTAmount > 0 ? dollar(totalOTAmount)    : '—'} color="var(--color-taxes)" />
        <MetricCard label="OT % of Labor Cost" value={`${otPct}%`} sub="Overtime share of total labor cost" color={otPctColor} />
        <MetricCard label="Employees w/ OT" value={String(byEmployee.length)} />
      </div>

      {chartData.length > 0 && (
        <ChartCard title="Overtime Labor Cost — Top 15 Employees" height={Math.max(240, chartData.length * 26 + 60)} accentColor={otHoursColor}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 72, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
              <XAxis type="number" tick={{ fill: isDark ? '#4d6a82' : 'var(--text-muted)', fontSize: 10 }} tickFormatter={dollar} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={110} tick={{ fill: isDark ? '#dfe3eb' : '#1e293b', fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => [dollar(Number(v)), 'OT Labor Cost']} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 0, fontSize: 12 }} />
              <Bar dataKey="amount" fill={otHoursColor} radius={0} barSize={8}>
                <LabelList dataKey="amount" position="right" formatter={(v: unknown) => dollar(Number(v))} style={{ fill: isDark ? '#ffffff' : '#0e1f44', fontSize: 11, fontWeight: 500 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, padding: '20px 24px', overflowX: 'auto' }}>
        <SectionLabel>Overtime Detail by Employee</SectionLabel>
        {byEmployee.length === 0 ? <NoData /> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><TH>Employee</TH><TH right color="var(--text-muted)">OT Hours</TH><TH right color={otHoursColor}>OT Labor Cost</TH></tr></thead>
            <tbody>
              {byEmployee.map((r, i) => (
                <tr key={i} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <TD>{formatName(r.name)}</TD>
                  <TD right muted>{r.hours > 0 ? r.hours.toFixed(1) : '—'}</TD>
                  <td style={{ padding: '7px 0', textAlign: 'right', fontWeight: 700, color: otHoursColor, fontSize: 12 }}>{dollar(r.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// ── page: Statistics ──────────────────────────────────────────────────────────

function StatisticsPage({ employees, earningsRows, laborRows, turnoverRows }: {
  employees: EmployeeRecord[]; earningsRows: EarningsRecord[]
  laborRows: LaborRecord[]; turnoverRows: TurnoverRecord[]
}) {
  const totalEarnings = earningsRows.reduce((s, r) => s + r.earningsAmount, 0)
  const totalHours    = earningsRows.reduce((s, r) => s + r.earningsHours, 0)
  const otRows        = earningsRows.filter(r => r.payItemName === 'Overtime Earn' || r.payItemName === 'Blended OT AMT')
  const otEarnings    = otRows.reduce((s, r) => s + r.earningsAmount, 0)
  const otHours       = otRows.reduce((s, r) => s + r.earningsHours, 0)
  const avgEarnings   = employees.length > 0 && totalEarnings > 0 ? totalEarnings / employees.length : 0
  const avgHours      = employees.length > 0 && totalHours    > 0 ? totalHours    / employees.length : 0
  const otPct         = totalEarnings > 0 ? (otEarnings / totalEarnings) * 100 : 0
  const newHires      = turnoverRows.filter(t => isNewHire(t.status, t.statusReason)).length
  const terms         = turnoverRows.filter(t => isTermination(t.status, t.statusReason)).length

  const totalLabor    = laborRows.reduce((s, r) => s + r.salaryEarnings + r.bonus + r.employerTaxes + r.commission + r.hourlyEarnings + r.overtime + r.pto + r.expenses + r.nec1099 + r.sick + r.holiday, 0)
  const costPerHead   = employees.length > 0 && totalLabor > 0 ? totalLabor / employees.length : 0

  // Earnings by pay item for bar chart
  const byPayItem = useMemo(() => {
    const m: Record<string, number> = {}
    earningsRows.forEach(r => { const k = r.payItemName || 'Other'; m[k] = (m[k] ?? 0) + r.earningsAmount })
    return Object.entries(m).map(([name, value]) => ({ name, value, color: PAY_COLORS[name] ?? 'var(--text-muted)' })).sort((a, b) => b.value - a.value)
  }, [earningsRows])

  const stats = [
    { label: 'Total Employees',        value: String(employees.length),             color: 'var(--accent-info)' },
    { label: 'Total Labor Cost',        value: totalEarnings > 0 ? dollar(totalEarnings) : '—', color: 'var(--accent-earnings)' },
    { label: 'Avg Labor Cost / Employee',value: avgEarnings > 0 ? dollar(avgEarnings)   : '—', color: 'var(--accent-earnings)' },
    { label: 'Total Hours',            value: totalHours    > 0 ? totalHours.toFixed(0) : '—', color: 'var(--text-primary)' },
    { label: 'Avg Hours / Employee',   value: avgHours      > 0 ? avgHours.toFixed(1)   : '—', color: 'var(--text-primary)' },
    { label: 'Total OT Hours',         value: otHours       > 0 ? otHours.toFixed(1)    : '—', color: 'var(--accent-taxes)' },
    { label: 'OT Labor Cost',            value: otEarnings    > 0 ? dollar(otEarnings)    : '—', color: 'var(--accent-taxes)' },
    { label: 'OT % of Labor Cost',      value: `${otPct.toFixed(1)}%`,                          color: otPct > 15 ? 'var(--danger)' : 'var(--success)' },
    { label: 'Total Labor Cost',       value: totalLabor    > 0 ? dollar(totalLabor)    : '—', color: 'var(--accent-taxes)' },
    { label: 'Cost per Head',          value: costPerHead   > 0 ? dollar(costPerHead)   : '—', color: 'var(--accent-taxes)' },
    { label: 'New Hires',              value: String(newHires),                                color: 'var(--accent-info)' },
    { label: 'Terminations',           value: String(terms),                                   color: terms > 0 ? 'var(--accent-taxes)' : 'var(--text-muted)' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {stats.map(s => <MetricCard key={s.label} label={s.label} value={s.value} color={s.color} />)}
      </div>

      {byPayItem.length > 0 && (
        <ChartCard title="Labor Cost by Pay Type" height={200}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byPayItem} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={dollar} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} width={64} />
              <Tooltip formatter={(v) => [dollar(Number(v)), 'Labor Cost']} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 0, fontSize: 12 }} />
              <Bar dataKey="value" radius={0}>
                {byPayItem.map((d, i) => (
                  <Cell key={i} fill={d.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  )
}

// ── main component ────────────────────────────────────────────────────────────

export default function DepartmentDashboard() {
  const { deptId } = useParams<{ deptId: string }>()
  const navigate = useNavigate()
  const pipeline = useDataPipeline()
  const [activePage, setActivePage] = useState<PageId>('overview')

  const isProcessing = deptId === '10'
  const navSections: { heading: string; items: { id: PageId; label: string }[] }[] = [
    { heading: 'DASHBOARD', items: [{ id: 'overview', label: 'Overview' }] },
    { heading: 'PEOPLE', items: [
      { id: 'employees', label: 'Employees' },
      { id: 'hires',     label: 'Hires & Terminations' },
    ]},
    { heading: 'FINANCIALS', items: [
      { id: 'labor',         label: 'Labor Cost' },
      ...(!isProcessing ? [{ id: 'wages' as PageId, label: 'Employee Wages' }] : []),
      { id: 'expenses',      label: 'Expense Types' },
      { id: 'subscriptions', label: 'Subscriptions' },
    ]},
    { heading: 'OPERATIONS', items: [
      { id: 'hours',    label: 'Hours' },
      { id: 'overtime', label: 'Overtime' },
      ...(isProcessing ? [
        { id: 'units' as PageId, label: 'Units / Loans' },
        { id: 'loans' as PageId, label: 'Loan Volume' },
      ] : []),
    ]},
    { heading: 'ANALYTICS', items: [{ id: 'statistics', label: 'Statistics' }] },
  ]

  const dept = useMemo(() => DEPARTMENTS.find(d => String(d.id) === deptId), [deptId])
  const deptColor     = dept ? (DEPT_COLORS[dept.code] ?? '#4d7cfe') : '#4d7cfe'
  const deptName      = dept?.name ?? ''
  const deptOrgFilter = dept?.orgFilter ?? deptName

  // ALL hooks before early returns
  const employees = useMemo(() => {
    const normD = normDept(deptName)
    const deptLower = deptName.toLowerCase().trim()
    const orgFilterLower = deptOrgFilter.toLowerCase()
    return pipeline.employees.filter(e => {
      const orgNorm = normDept(e.orgLevel1 ?? '')
      const orgLower = (e.orgLevel1 ?? '').toLowerCase().trim()
      return orgNorm === normD || orgLower === deptLower || orgLower.includes(deptLower) || orgNorm.includes(normD) || orgLower.includes(orgFilterLower)
    })
  }, [deptName, deptOrgFilter, pipeline.employees])

  const laborRows = useMemo(() => {
    const normD = normDept(deptName)
    const deptLower = deptName.toLowerCase().trim()
    const orgFilterLower = deptOrgFilter.toLowerCase()
    // Prefer filtering by org column embedded in labor records (historical — includes terminated employees).
    // Falls back to current Employee Listing only when labor file has no org column.
    const hasOrgInfo = pipeline.labor.some(l => l.orgLevel1 && l.orgLevel1.trim() !== '')
    if (hasOrgInfo) {
      return pipeline.labor.filter(l => {
        const orgNorm = normDept(l.orgLevel1 ?? '')
        const orgLower = (l.orgLevel1 ?? '').toLowerCase().trim()
        return orgNorm === normD || orgLower === deptLower || orgLower.includes(deptLower) || orgNorm.includes(normD) || orgLower.includes(orgFilterLower)
      })
    }
    const ids = new Set(employees.map(e => e.employeeId).filter(Boolean))
    return ids.size > 0 ? pipeline.labor.filter(l => ids.has(l.employeeId)) : []
  }, [deptName, deptOrgFilter, employees, pipeline.labor])

  const earningsRows = useMemo(() => {
    // Derive IDs from laborRows — already filtered historically by dept org column (or Employee Listing fallback).
    // EarningsRecord has no orgLevel1, so we piggyback on labor's department membership.
    const ids = new Set(laborRows.map(l => l.employeeId).filter(Boolean))
    if (ids.size > 0) return pipeline.earnings.filter(e => ids.has(e.employeeId))
    const empIds = new Set(employees.map(e => e.employeeId).filter(Boolean))
    return empIds.size > 0 ? pipeline.earnings.filter(e => empIds.has(e.employeeId)) : []
  }, [laborRows, employees, pipeline.earnings])

  const turnoverRows = useMemo(() => {
    const normD = normDept(deptName)
    const deptLower = deptName.toLowerCase().trim()
    const orgFilterLower = deptOrgFilter.toLowerCase()
    return pipeline.turnover.filter(t => {
      const orgNorm = normDept(t.orgLevel1 ?? '')
      const orgLower = (t.orgLevel1 ?? '').toLowerCase().trim()
      return orgNorm === normD || orgLower === deptLower || orgLower.includes(deptLower) || orgLower.includes(orgFilterLower)
    })
  }, [deptName, deptOrgFilter, pipeline.turnover])

  // Count employees for this department from IDB raw rows —
  // same filter as EmployeesPage so Overview and Employees always agree.
  const localHeadcount = useMemo(() => {
    const raw = pipeline.employeeRaw
    if (!raw.length) return 0
    const orgKey = Object.keys(raw[0] ?? {}).find(k =>
      k.toLowerCase().includes('organization') && k.includes('1')
    )
    const orgFilterLower = deptOrgFilter.toLowerCase()
    return raw.filter(row =>
      String(row[orgKey ?? ''] ?? '').toLowerCase().includes(orgFilterLower)
    ).length
  }, [deptOrgFilter, pipeline.employeeRaw])

  // Employee ID set — derived from laborRows (historical) for financial overview accuracy.
  const deptEmpIds = useMemo(() => {
    const ids = new Set(laborRows.map(l => l.employeeId).filter(Boolean))
    if (ids.size > 0) return ids
    return new Set(employees.map(e => e.employeeId).filter(Boolean))
  }, [laborRows, employees])

  // Company tax total read directly from raw labor rows (same column as Expense Types page).
  const companyTaxTotal = useMemo(
    () => sumDeptCompanyTaxes(pipeline.laborRaw, deptEmpIds),
    [pipeline.laborRaw, deptEmpIds]
  )

  useEffect(() => {
    if (!dept || pipeline.dataLoading) return
    console.log(`[Dashboard] "${deptName}" — employees:${employees.length}, labor:${laborRows.length}, earnings:${earningsRows.length}, turnover:${turnoverRows.length}`)
    if (pipeline.employeeRaw.length > 0 && employees.length === 0) {
      console.warn(`[Dashboard] No employees matched "${deptName}". Available orgLevel1:`, [...new Set(employees.map(e => e.orgLevel1))].slice(0, 10))
    }
  }, [dept, deptName, employees.length, laborRows.length, earningsRows.length, turnoverRows.length, pipeline.dataLoading, pipeline.employeeRaw.length, employees])

  // Early returns — AFTER all hooks
  if (!dept) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, flexDirection: 'column' }}>
        <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>Department not found</div>
        <button onClick={() => navigate('/')} style={BACK_BTN}>← Back to Portal</button>
      </div>
    )
  }

  if (pipeline.dataLoading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
        <div style={{ width: 32, height: 32, border: '3px solid var(--border-color)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading data…</div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  if (!pipeline.hasData) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column' }}>
        <TopBar dept={dept} deptColor={deptColor} onBack={() => navigate('/')} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 48 }}>
          <div style={{ fontSize: 40, marginBottom: 4 }}>📂</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>No data uploaded yet</div>
          <div style={{ fontSize: 14, color: 'var(--text-muted)', textAlign: 'center', maxWidth: 400 }}>Upload your Excel files on the Files &amp; Data page to populate this dashboard.</div>
          <button onClick={() => navigate('/', { state: { tab: 'files' } })} style={{ marginTop: 8, padding: '10px 24px', borderRadius: 0, background: 'var(--accent-primary)', color: '#fff', border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            Go to Files &amp; Data →
          </button>
        </div>
      </div>
    )
  }

  const pageProps = { employees, laborRows, earningsRows, turnoverRows }

  return (
    <div style={{ height: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <TopBar dept={dept} deptColor={deptColor} onBack={() => navigate('/')} />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Sidebar */}
        <aside style={{ width: 220, background: 'var(--sidebar-bg)', borderRight: '1px solid var(--border-color)', flexShrink: 0, overflowY: 'auto', padding: '16px 0' }}>
          {navSections.map(section => (
            <div key={section.heading} style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--sidebar-section-text)', letterSpacing: '0.12em', padding: '8px 16px 4px', textTransform: 'uppercase' }}>
                {section.heading}
              </div>
              {section.items.map(item => {
                const active = activePage === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => setActivePage(item.id)}
                    style={{
                      display: 'block', width: '100%', textAlign: 'left',
                      padding: '8px 16px', background: active ? 'var(--sidebar-active-bg)' : 'transparent',
                      borderLeft: `2px solid ${active ? 'var(--sidebar-active-text)' : 'transparent'}`,
                      color: active ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)', fontSize: 13, fontWeight: active ? 600 : 400,
                      cursor: 'pointer', border: 'none', borderRadius: 0, transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={e => { if (!active) (e.currentTarget as HTMLButtonElement).style.color = 'var(--sidebar-active-text)' }}
                    onMouseLeave={e => { if (!active) (e.currentTarget as HTMLButtonElement).style.color = 'var(--sidebar-text)' }}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
          ))}
        </aside>

        {/* Content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '28px 32px' }}>
          {activePage === 'overview'      && <OverviewPage            {...pageProps} localHeadcount={localHeadcount} companyTaxTotal={companyTaxTotal} />}
          {activePage === 'employees'     && <EmployeesPage           employees={employees} />}
          {activePage === 'hires'         && <HiresPage               turnoverRows={turnoverRows} />}
          {activePage === 'labor'         && <LaborDistributionPage />}
          {activePage === 'wages'         && <WagesPage               earningsRows={earningsRows} />}
          {activePage === 'expenses'      && <ExpensesPage       laborRows={laborRows} />}
          {activePage === 'subscriptions' && <SubscriptionsPage  laborRows={laborRows} />}
          {activePage === 'hours'         && <HoursPage          earningsRows={earningsRows} />}
          {activePage === 'overtime'      && <OvertimePage       earningsRows={earningsRows} />}
          {activePage === 'statistics'    && <StatisticsPage     employees={employees} earningsRows={earningsRows} laborRows={laborRows} turnoverRows={turnoverRows} />}
          {activePage === 'units'         && isProcessing        && <ProcUnitsPage />}
          {activePage === 'loans'         && isProcessing        && <ProcLoanVolumePage />}
        </main>
      </div>
    </div>
  )
}

// ── top bar ───────────────────────────────────────────────────────────────────

const BACK_BTN: React.CSSProperties = {
  padding: '8px 16px', borderRadius: 0,
  background: 'var(--nav-btn)', border: '1px solid var(--nav-btn-border)',
  color: 'var(--nav-text)', fontSize: 13, fontWeight: 500, cursor: 'pointer',
}

function TopBar({ dept, deptColor, onBack }: { dept: { name: string; code: string }; deptColor: string; onBack: () => void }) {
  const { isDark, toggleTheme } = useTheme()
  return (
    <header style={{ background: 'var(--nav-bg)', borderBottom: '1px solid var(--nav-btn-border)', padding: '0 24px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, zIndex: 100 }}>
      {/* Left: brand + dept info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ width: 36, height: 36, borderRadius: 0, background: 'var(--badge-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12, color: '#fff', flexShrink: 0 }}>BFG</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--nav-text)', lineHeight: 1.2 }}>Barrett Financial Group</div>
          <div style={{ fontSize: 11, color: 'var(--nav-subtext)', marginTop: 1 }}>{dept.name} Department · FY 2026</div>
        </div>
        <div style={{ width: 1, height: 28, background: 'var(--nav-btn-border)', margin: '0 4px' }} />
        {/* Live badge */}
        <span style={{ fontSize: 11, fontWeight: 600, color: isDark ? 'var(--accent-live)' : 'var(--success)', background: isDark ? 'rgba(239, 159, 39,0.10)' : 'rgba(34,197,94,0.12)', border: `1px solid ${isDark ? 'rgba(239, 159, 39,0.25)' : 'rgba(34,197,94,0.25)'}`, padding: '3px 10px', borderRadius: 0, display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: isDark ? 'var(--accent-live)' : 'var(--success)', display: 'inline-block' }} />
          Live · Q1 2026
        </span>
        {/* Dept label */}
        <span style={{
          fontSize: 12, fontWeight: 600, padding: '3px 12px', borderRadius: 0,
          color:      isDark ? '#dfe3eb'                    : '#ffffff',
          background: isDark ? 'rgba(223,227,235,0.12)'    : 'rgba(46,144,250,0.12)',
          border:     isDark ? '0.5px solid rgba(223,227,235,0.4)' : '0.5px solid rgba(46,144,250,0.4)',
        }}>
          {dept.name}
        </span>
      </div>
      {/* Right: theme toggle + back button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ThemeToggle isDark={isDark} onToggle={toggleTheme} />
        <button onClick={onBack} style={BACK_BTN}>← Portal Home</button>
      </div>
    </header>
  )
}

