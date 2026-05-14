import { useDepartments } from '../../hooks/useApi'
import DepartmentGrid from '../DepartmentGrid'

export default function OverviewTab() {
  const { data: departments, loading: loadingDepts } = useDepartments()

  return (
    <div>
      {/* Hero */}
      <div style={{ marginBottom: 52, paddingTop: 8 }}>
        <div style={{
          fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
          textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 14,
        }}>
          DEPARTMENT HUB
        </div>
        <h1 style={{ margin: '0 0 14px', lineHeight: 1.15, letterSpacing: '-0.03em' }}>
          <span style={{ display: 'block', fontSize: 44, fontWeight: 800, color: 'var(--text-primary)' }}>
            Barrett Financial
          </span>
          <span style={{ display: 'block', fontSize: 44, fontWeight: 800, color: 'var(--accent-primary)' }}>
            Analytics Portal
          </span>
        </h1>
        <p style={{ fontSize: 15, color: 'var(--text-muted)', margin: 0, maxWidth: 460, lineHeight: 1.6 }}>
          Select a department to view reports and dashboards
        </p>
      </div>

      {/* Departments */}
      <div>
        <div style={{
          fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
          textTransform: 'uppercase', letterSpacing: '0.12em',
          paddingBottom: 12, marginBottom: 16,
          borderBottom: '1px solid var(--border-color)',
        }}>
          DEPARTMENTS
        </div>
        <DepartmentGrid
          departments={departments}
          loading={loadingDepts}
        />
      </div>
    </div>
  )
}
