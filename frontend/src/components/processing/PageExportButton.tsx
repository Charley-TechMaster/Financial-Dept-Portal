import { useState } from 'react'
import { exportSheetXLSX, exportSheetCSV } from '../../utils/workbookHelpers'
import type { SheetData } from '../../context/ProcessingContext'

interface Props {
  data: SheetData
  filename: string
}

export default function PageExportButton({ data, filename }: Props) {
  const [open, setOpen] = useState(false)

  function handle(fmt: 'xlsx' | 'csv') {
    setOpen(false)
    fmt === 'xlsx' ? exportSheetXLSX(data, filename) : exportSheetCSV(data, filename)
  }

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          padding: '6px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, fontWeight: 500,
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
        }}
      >
        ↓ Export
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 10 }} />
          <div style={{
            position: 'absolute', right: 0, top: '100%', marginTop: 4, zIndex: 20,
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)', boxShadow: 'var(--shadow)',
            overflow: 'hidden', minWidth: 120,
          }}>
            {(['xlsx', 'csv'] as const).map(fmt => (
              <button
                key={fmt}
                onClick={() => handle(fmt)}
                style={{
                  display: 'block', width: '100%', padding: '9px 16px', textAlign: 'left',
                  background: 'transparent', border: 'none', color: 'var(--text-secondary)',
                  fontSize: 13, cursor: 'pointer',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-blue-dim)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
