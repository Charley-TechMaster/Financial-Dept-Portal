import { useRef, useState, useEffect } from 'react'
import { useDataPipeline } from '../../context/DataPipelineContext'

function fmtUploadedAt(iso: string) {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

interface UploadedFile {
  id: string
  fileName: string
  recordCount: number
  uploadedAt: string
  dateRange?: { from: string; to: string }
}

interface UploadZoneProps {
  label: string
  description: string
  files: UploadedFile[]
  isLoading: boolean
  error: string | null
  onFile: (file: File) => void
  onRemove: (id: string) => void
  onClear: () => void
  accent: string
}

function UploadZone({ label, description, files, isLoading, error, onFile, onRemove, onClear, accent }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const hasData = files.length > 0
  const totalRecords = files.reduce((s, f) => s + f.recordCount, 0)

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) { onFile(file); e.target.value = '' }
  }

  return (
    <div className="bfg-card" style={{
      background: 'var(--card-outer-bg)',
      border: `1px solid ${dragging ? accent : hasData ? accent + '44' : error ? 'rgba(239,68,68,0.3)' : 'var(--border-color)'}`,
      borderRadius: 0,
      padding: '18px 20px',
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
      transition: 'border-color 0.15s ease',
    }}>

      {/* ── Header: label + status badge + Clear Data ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{label}</span>
            <span style={{
              fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 0, whiteSpace: 'nowrap',
              color:      hasData ? '#22c55e' : 'var(--text-muted)',
              background: hasData ? 'rgba(34,197,94,0.12)' : 'var(--btn-subtle)',
            }}>
              {hasData ? '● Data loaded' : '○ No file uploaded'}
            </span>
            {hasData && (
              <span style={{ fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                {files.length} file{files.length !== 1 ? 's' : ''} · {totalRecords.toLocaleString()} records
              </span>
            )}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>{description}</div>
        </div>

        {hasData && (
          <button
            onClick={onClear}
            title="Remove all uploaded data for this category"
            style={{
              flexShrink: 0, padding: '4px 10px', borderRadius: 0,
              background: 'transparent', border: '1px solid rgba(239,68,68,0.4)',
              color: '#ef4444', fontSize: 11, fontWeight: 500, cursor: 'pointer',
              transition: 'border-color 0.15s, background 0.15s',
            }}
            onMouseEnter={e => {
              const b = e.currentTarget as HTMLButtonElement
              b.style.background = 'rgba(239,68,68,0.08)'; b.style.borderColor = '#ef4444'
            }}
            onMouseLeave={e => {
              const b = e.currentTarget as HTMLButtonElement
              b.style.background = 'transparent'; b.style.borderColor = 'rgba(239,68,68,0.4)'
            }}
          >
            Clear Data
          </button>
        )}
      </div>

      {/* ── Uploaded file list ── */}
      {hasData && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {files.map(f => (
            <div key={f.id} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              background: 'var(--bg-row-alt)', borderRadius: 0, padding: '6px 10px',
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {f.fileName}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>
                  {f.recordCount.toLocaleString()} records · {fmtUploadedAt(f.uploadedAt)}
                  {f.dateRange && <span style={{ color: '#4a9eff' }}> · {f.dateRange.from} → {f.dateRange.to}</span>}
                </div>
              </div>
              <button
                onClick={() => onRemove(f.id)}
                title="Remove this file"
                style={{
                  marginLeft: 8, padding: '2px 8px', borderRadius: 0,
                  background: 'transparent', border: '1px solid rgba(107,114,128,0.4)',
                  color: 'var(--text-muted)', fontSize: 10, cursor: 'pointer', flexShrink: 0,
                }}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ── Drop zone ── */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !isLoading && inputRef.current?.click()}
        style={{
          border: `1px dashed ${dragging ? accent : 'rgba(255,255,255,0.12)'}`,
          borderRadius: 0, padding: '10px 16px', textAlign: 'center',
          cursor: isLoading ? 'wait' : 'pointer',
          background: dragging ? accent + '10' : 'transparent',
          transition: 'all 0.15s ease', fontSize: 12,
          color: isLoading ? accent : 'var(--text-muted)',
        }}
      >
        {/* accept any file — category is determined by which button the user clicks, not the file name */}
        <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={handleChange} />
        {isLoading ? '⟳ Parsing…' : hasData ? '+ Add another file' : 'Click or drop file here'}
      </div>

      {error && (
        <div style={{ fontSize: 11, color: '#ef4444', background: 'rgba(239,68,68,0.08)', padding: '6px 10px', borderRadius: 0 }}>
          {error}
        </div>
      )}
    </div>
  )
}

export default function FilesTab() {
  const pipeline = useDataPipeline()
  const [employeeResetFlag, setEmployeeResetFlag] = useState(() => localStorage.getItem('bfg_employee_reset') === 'true')

  // Clear the reset flag once the user successfully re-uploads employee data
  useEffect(() => {
    if (pipeline.employeeFiles.length > 0 && employeeResetFlag) {
      localStorage.removeItem('bfg_employee_reset')
      setEmployeeResetFlag(false)
    }
  }, [pipeline.employeeFiles.length, employeeResetFlag])

  const allLoaded = pipeline.employeeFiles.length > 0 && pipeline.laborFiles.length > 0 &&
    pipeline.earningsFiles.length > 0 && pipeline.turnoverFiles.length > 0

  // Aggregate all uploaded files across categories for the File Storage table.
  // Loaded from localStorage on mount via context's lazy state init — survives page refresh.
  const allStoredFiles = [
    ...pipeline.employeeFiles.map(({ id, fileName, uploadedAt, recordCount, dateRange }) => ({
      id, fileName, uploadedAt, recordCount, dateRange, category: 'Employee Listing', color: '#4a9eff', onRemove: pipeline.removeEmployeeFile,
    })),
    ...pipeline.laborFiles.map(({ id, fileName, uploadedAt, recordCount, dateRange }) => ({
      id, fileName, uploadedAt, recordCount, dateRange, category: 'Labor Distribution', color: '#22c55e', onRemove: pipeline.removeLaborFile,
    })),
    ...pipeline.earningsFiles.map(({ id, fileName, uploadedAt, recordCount, dateRange }) => ({
      id, fileName, uploadedAt, recordCount, dateRange, category: 'Earnings, Blended & OT', color: '#a855f7', onRemove: pipeline.removeEarningsFile,
    })),
    ...pipeline.turnoverFiles.map(({ id, fileName, uploadedAt, recordCount, dateRange }) => ({
      id, fileName, uploadedAt, recordCount, dateRange, category: 'Hiring & Turnover', color: '#f97316', onRemove: pipeline.removeTurnoverFile,
    })),
  ].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())

  const hasNoFiles = allStoredFiles.length === 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>

      {/* ── Employee reset notice ─────────────────────────────────────────────── */}
      {employeeResetFlag && (
        <div style={{ padding: '12px 16px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 0, fontSize: 12, color: '#ef4444', lineHeight: 1.6 }}>
          <strong>Employee Listing data was reset due to duplicate records</strong> — please re-upload your Employee Listing file.
        </div>
      )}

      {/* ── Migration notice ─────────────────────────────────────────────────── */}
      {hasNoFiles && !employeeResetFlag && (
        <div style={{ padding: '12px 16px', background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.25)', borderRadius: 0, fontSize: 12, color: '#fbbf24', lineHeight: 1.6 }}>
          <strong>Data storage upgraded to IndexedDB</strong> — previous uploads were cleared to complete the migration.
          Please re-upload all four Excel files below to restore your data.
        </div>
      )}

      {/* ── Data Import ──────────────────────────────────────────────────────── */}
      <section>
        <div style={{
          fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
          textTransform: 'uppercase', letterSpacing: '0.12em',
          paddingBottom: 12, marginBottom: 16,
          borderBottom: '1px solid var(--border-color)',
        }}>
          Data Import
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
          <UploadZone
            label="Employee Listing"
            description="Employee name, ID, Organization (level 1 & 2), Position, Supervisor"
            files={pipeline.employeeFiles}
            isLoading={pipeline.uploading.employees}
            error={pipeline.errors.employees}
            onFile={pipeline.addEmployeeListing}
            onRemove={pipeline.removeEmployeeFile}
            onClear={pipeline.clearEmployeeFiles}
            accent="#4a9eff"
          />
          <UploadZone
            label="Labor Distribution"
            description="Salary, bonus, employer taxes, commission, hourly, OT, PTO, expenses, 1099-NEC, sick, holiday"
            files={pipeline.laborFiles}
            isLoading={pipeline.uploading.labor}
            error={pipeline.errors.labor}
            onFile={pipeline.addLaborDistribution}
            onRemove={pipeline.removeLaborFile}
            onClear={pipeline.clearLaborFiles}
            accent="#22c55e"
          />
          <UploadZone
            label="Earnings, Blended & Overtime"
            description="Pay item name, earnings hours & amount, check date, check number per employee"
            files={pipeline.earningsFiles}
            isLoading={pipeline.uploading.earnings}
            error={pipeline.errors.earnings}
            onFile={pipeline.addEarningsBlended}
            onRemove={pipeline.removeEarningsFile}
            onClear={pipeline.clearEarningsFiles}
            accent="#a855f7"
          />
          <UploadZone
            label="Hiring & Turnover"
            description="Status, status reason, change date, position, Organization (level 1), supervisor"
            files={pipeline.turnoverFiles}
            isLoading={pipeline.uploading.turnover}
            error={pipeline.errors.turnover}
            onFile={pipeline.addHiringTurnover}
            onRemove={pipeline.removeTurnoverFile}
            onClear={pipeline.clearTurnoverFiles}
            accent="#f97316"
          />
        </div>

        {allLoaded && (
          <div style={{ marginTop: 12, padding: '10px 14px', background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 0, fontSize: 12, color: '#22c55e' }}>
            ✓ All four data sources loaded — click any department card on the Overview tab to view its dashboard
          </div>
        )}
        {pipeline.hasData && !allLoaded && (
          <div style={{ marginTop: 12, fontSize: 12, color: 'var(--text-muted)' }}>
            ● Partial data loaded — click a department card to see what's available so far
          </div>
        )}
      </section>

      {/* ── File Storage ─────────────────────────────────────────────────────── */}
      <section>
        <div style={{
          fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
          textTransform: 'uppercase', letterSpacing: '0.12em',
          paddingBottom: 12, marginBottom: 16,
          borderBottom: '1px solid var(--border-color)',
        }}>
          File Storage
        </div>

        {allStoredFiles.length === 0 ? (
          <div className="bfg-card" style={{
            background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)',
            borderRadius: 0, padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13,
          }}>
            No files uploaded yet. Use the Data Import section above to load Excel files.
          </div>
        ) : (
          <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border-color)', borderRadius: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  {['File Name', 'Category', 'Uploaded', 'Rows', ''].map((h, i) => (
                    <th key={i} style={{
                      padding: '11px 16px', textAlign: i === 4 ? 'right' : 'left',
                      color: 'var(--text-muted)', fontWeight: 600, fontSize: 11,
                      textTransform: 'uppercase', letterSpacing: '0.06em',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allStoredFiles.map((f, idx) => (
                  <tr
                    key={f.id}
                    style={{ borderBottom: idx < allStoredFiles.length - 1 ? '1px solid var(--border-color)' : 'none' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(59,91,219,0.06)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '11px 16px', fontWeight: 500, color: 'var(--text-primary)', maxWidth: 300 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                        {f.fileName}
                      </span>
                    </td>
                    <td style={{ padding: '11px 16px' }}>
                      <span style={{
                        fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 0,
                        whiteSpace: 'nowrap', color: f.color, background: f.color + '22',
                      }}>
                        {f.category}
                      </span>
                    </td>
                    <td style={{ padding: '11px 16px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {fmtUploadedAt(f.uploadedAt)}
                    </td>
                    <td style={{ padding: '11px 16px', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                      {f.recordCount.toLocaleString()}
                    </td>
                    <td style={{ padding: '11px 16px', textAlign: 'right' }}>
                      <button
                        onClick={() => f.onRemove(f.id)}
                        style={{
                          padding: '3px 10px', borderRadius: 0, background: 'transparent',
                          border: '1px solid rgba(239,68,68,0.4)', color: '#ef4444',
                          fontSize: 11, cursor: 'pointer',
                        }}
                        onMouseEnter={e => {
                          const b = e.currentTarget as HTMLButtonElement
                          b.style.borderColor = '#ef4444'; b.style.background = 'rgba(239,68,68,0.08)'
                        }}
                        onMouseLeave={e => {
                          const b = e.currentTarget as HTMLButtonElement
                          b.style.borderColor = 'rgba(239,68,68,0.4)'; b.style.background = 'transparent'
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </div>
  )
}

