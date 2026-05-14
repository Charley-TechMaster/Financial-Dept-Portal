interface Props {
  label: string
  value: string
  sub?: string
  color?: string
}

export default function KpiCard({ label, value, sub, color }: Props) {
  return (
    <div className="bfg-card" style={{
      background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)',
      borderRadius: 'var(--radius)', padding: '16px 20px',
    }}>
      <div style={{ fontSize: 10, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, color: color ?? 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1 }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>{sub}</div>}
    </div>
  )
}
