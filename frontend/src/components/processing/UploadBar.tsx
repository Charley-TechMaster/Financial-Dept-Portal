import { useRef, useState } from 'react'
import { useProcessingData } from '../../context/ProcessingContext'
import SheetMappingModal from './SheetMappingModal'

export default function UploadBar() {
  const { isLoaded, workbookName, uploadWorkbook, clearWorkbook, sheets } = useProcessingData()
  const [uploading, setUploading] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      await uploadWorkbook(file)
      setShowModal(true)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <>
      <div className="bfg-card" style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '0 24px', height: 48,
        background: 'var(--card-outer-bg)', borderBottom: '0.5px solid var(--border)',
        flexShrink: 0,
      }}>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          style={{ display: 'none' }}
          onChange={handleFile}
        />

        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          style={{
            padding: '5px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, fontWeight: 600,
            background: uploading ? 'var(--accent-blue-dim)' : 'var(--accent-blue)',
            color: uploading ? 'var(--accent-blue)' : '#fff',
            border: '1px solid var(--accent-blue)', cursor: uploading ? 'wait' : 'pointer',
            display: 'flex', alignItems: 'center', gap: 6,
          }}
        >
          {uploading ? '⏳ Parsing…' : '↑ Upload Workbook'}
        </button>

        {isLoaded && (
          <>
            <button
              onClick={() => setShowModal(true)}
              style={{
                padding: '5px 12px', borderRadius: 'var(--radius-sm)', fontSize: 12,
                background: 'transparent', border: '1px solid var(--border)',
                color: 'var(--text-secondary)', cursor: 'pointer',
              }}
            >
              ⚙ Remap Sheets
            </button>

            <span style={{
              fontSize: 11, fontWeight: 600, padding: '3px 10px',
              background: 'var(--success-dim)', color: 'var(--success)',
              border: '1px solid rgba(34,197,94,0.25)', borderRadius: 0,
              display: 'flex', alignItems: 'center', gap: 5,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} />
              Data loaded
            </span>

            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {workbookName} · {sheets.length} sheet{sheets.length !== 1 ? 's' : ''}
            </span>

            <button
              onClick={() => { if (confirm('Clear the loaded workbook and all mappings?')) clearWorkbook() }}
              style={{
                marginLeft: 'auto', padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: 11,
                background: 'transparent', border: '1px solid var(--border)',
                color: 'var(--text-muted)', cursor: 'pointer',
              }}
            >
              ✕ Clear
            </button>
          </>
        )}

        {!isLoaded && (
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Upload an .xlsx workbook to populate the dashboard pages.
          </span>
        )}
      </div>

      {showModal && <SheetMappingModal onClose={() => setShowModal(false)} />}
    </>
  )
}

