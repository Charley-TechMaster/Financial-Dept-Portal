import { useState } from 'react'
import { exportXLSX, exportCSV, exportPDF, exportJSON } from '../utils/exportUtils'
import type { DepartmentMetrics } from '../types'

interface Props {
  metrics: DepartmentMetrics[]
}

type Format = 'xlsx' | 'csv' | 'pdf' | 'json'

const BUTTONS: { format: Format; label: string; icon: string; color: string }[] = [
  { format: 'xlsx', label: 'XLSX',  icon: '📊', color: '#22c55e' },
  { format: 'csv',  label: 'CSV',   icon: '📋', color: '#4a9eff' },
  { format: 'pdf',  label: 'PDF',   icon: '📄', color: '#f59e0b' },
  { format: 'json', label: 'JSON',  icon: '{ }', color: '#a855f7' },
]

export default function ExportButtons({ metrics }: Props) {
  const [busy, setBusy] = useState<Format | null>(null)

  async function handleExport(format: Format) {
    if (busy) return
    setBusy(format)
    try {
      await new Promise(r => setTimeout(r, 50)) // let UI update
      switch (format) {
        case 'xlsx': exportXLSX(metrics); break
        case 'csv':  exportCSV(metrics);  break
        case 'pdf':  exportPDF(metrics);  break
        case 'json': exportJSON(metrics); break
      }
    } finally {
      setBusy(null)
    }
  }

  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
      <span style={{ fontSize: 12, color: 'var(--text-secondary)', alignSelf: 'center', marginRight: 4 }}>Export:</span>
      {BUTTONS.map(({ format, label, icon, color }) => {
        const isBusy = busy === format
        return (
          <button
            key={format}
            onClick={() => handleExport(format)}
            disabled={!!busy}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 'var(--radius-sm)',
              border: `1px solid ${color}44`,
              background: isBusy ? color + '22' : 'transparent',
              color: isBusy ? color : 'var(--text-secondary)',
              fontSize: 12, fontWeight: 500, cursor: busy ? 'wait' : 'pointer',
              transition: 'all var(--transition)',
            }}
            onMouseEnter={e => {
              if (!busy) {
                ;(e.currentTarget as HTMLButtonElement).style.background = color + '22'
                ;(e.currentTarget as HTMLButtonElement).style.color = color
                ;(e.currentTarget as HTMLButtonElement).style.borderColor = color + '88'
              }
            }}
            onMouseLeave={e => {
              if (!busy) {
                ;(e.currentTarget as HTMLButtonElement).style.background = 'transparent'
                ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--text-secondary)'
                ;(e.currentTarget as HTMLButtonElement).style.borderColor = color + '44'
              }
            }}
          >
            <span style={{ fontSize: format === 'json' ? 10 : 14 }}>{isBusy ? '⏳' : icon}</span>
            {label}
          </button>
        )
      })}
    </div>
  )
}
