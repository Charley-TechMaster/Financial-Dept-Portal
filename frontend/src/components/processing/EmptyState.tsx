interface Props {
  type?: 'no-workbook' | 'no-mapping'
  pageName?: string
}

export default function EmptyState({ type = 'no-workbook', pageName }: Props) {
  if (type === 'no-mapping') {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '80px 32px', textAlign: 'center',
      }}>
        <div style={{ fontSize: 40, marginBottom: 16, opacity: 0.5 }}>🗂</div>
        <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
          No sheet mapped{pageName ? ` to ${pageName}` : ''}
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 380 }}>
          Click <strong style={{ color: 'var(--accent-blue)' }}>Remap Sheets</strong> in the toolbar above to
          assign a workbook sheet to this page.
        </div>
      </div>
    )
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '80px 32px', textAlign: 'center',
    }}>
      <div style={{ fontSize: 40, marginBottom: 16, opacity: 0.4 }}>📂</div>
      <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
        No workbook loaded
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 420 }}>
        Use <strong style={{ color: 'var(--accent-blue)' }}>Upload Workbook</strong> in the toolbar above
        to load an .xlsx or .xls file. You'll then map each sheet to a dashboard page.
      </div>
    </div>
  )
}
