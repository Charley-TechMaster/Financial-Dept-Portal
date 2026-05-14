import { useState } from 'react'
import { useProcessingData, PAGE_KEYS, PAGE_LABELS, type PageKey } from '../../context/ProcessingContext'

interface Props {
  onClose: () => void
}

export default function SheetMappingModal({ onClose }: Props) {
  const { sheets, mappings, updateMapping, clearMapping } = useProcessingData()
  const [local, setLocal] = useState<Partial<Record<PageKey, string>>>({ ...mappings })

  const sheetNames = sheets.map(s => s.name)

  function save() {
    for (const key of PAGE_KEYS) {
      if (local[key]) updateMapping(key, local[key]!)
      else clearMapping(key)
    }
    onClose()
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center',
      backdropFilter: 'blur(4px)',
    }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius)', width: 560, maxWidth: '95vw',
        maxHeight: '90vh', display: 'flex', flexDirection: 'column',
        boxShadow: 'var(--shadow)',
      }}>
        {/* Header */}
        <div style={{
          padding: '18px 24px', borderBottom: '1px solid var(--border)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>Map Workbook Sheets to Pages</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              {sheetNames.length} sheet{sheetNames.length !== 1 ? 's' : ''} available · Select "None" to leave a page empty
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 18, cursor: 'pointer', lineHeight: 1 }}>✕</button>
        </div>

        {/* Body */}
        <div style={{ overflowY: 'auto', flex: 1 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '10px 24px', textAlign: 'left', fontSize: 10, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', background: 'var(--bg-card)' }}>Page</th>
                <th style={{ padding: '10px 24px', textAlign: 'left', fontSize: 10, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', background: 'var(--bg-card)' }}>Sheet</th>
              </tr>
            </thead>
            <tbody>
              {PAGE_KEYS.map((key, idx) => (
                <tr
                  key={key}
                  style={{ borderBottom: idx < PAGE_KEYS.length - 1 ? '1px solid var(--border)' : 'none' }}
                >
                  <td style={{ padding: '10px 24px', fontSize: 13, fontWeight: 500 }}>
                    {PAGE_LABELS[key]}
                  </td>
                  <td style={{ padding: '8px 24px' }}>
                    <select
                      value={local[key] ?? ''}
                      onChange={e => setLocal(l => ({ ...l, [key]: e.target.value || undefined }))}
                      style={{
                        width: '100%', padding: '6px 10px', borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-primary)', border: '1px solid var(--border)',
                        color: local[key] ? 'var(--text-primary)' : 'var(--text-muted)',
                        fontSize: 12, cursor: 'pointer', outline: 'none',
                      }}
                    >
                      <option value="">— None —</option>
                      {sheetNames.map(n => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 24px', borderTop: '1px solid var(--border)',
          display: 'flex', justifyContent: 'flex-end', gap: 10,
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '8px 18px', borderRadius: 'var(--radius-sm)', fontSize: 13,
              background: 'transparent', border: '1px solid var(--border)',
              color: 'var(--text-secondary)', cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            onClick={save}
            style={{
              padding: '8px 20px', borderRadius: 'var(--radius-sm)', fontSize: 13, fontWeight: 600,
              background: 'var(--accent-blue)', border: '1px solid var(--accent-blue)',
              color: '#fff', cursor: 'pointer',
            }}
          >
            Save Mapping
          </button>
        </div>
      </div>
    </div>
  )
}
