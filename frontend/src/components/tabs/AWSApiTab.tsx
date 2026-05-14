import { API_ENDPOINTS } from '../../data/mockData'
import type { HttpMethod, EndpointStatus } from '../../types'

const METHOD_COLORS: Record<HttpMethod, string> = {
  GET:    '#22c55e',
  POST:   '#4a9eff',
  PUT:    '#f59e0b',
  DELETE: '#ef4444',
}

const STATUS_COLORS: Record<EndpointStatus, string> = {
  operational: '#22c55e',
  degraded:    '#f59e0b',
  down:        '#ef4444',
}

const AWS_SERVICES = [
  { name: 'API Gateway',          status: 'operational' as EndpointStatus, region: 'us-east-1', arn: 'arn:aws:apigateway:us-east-1::/restapis/abc123xyz' },
  { name: 'Lambda (11 functions)', status: 'operational' as EndpointStatus, region: 'us-east-1', runtime: 'Node.js 20.x' },
  { name: 'Aurora PostgreSQL',    status: 'operational' as EndpointStatus, region: 'us-east-1', engine: 'Serverless v2' },
  { name: 'S3 (file storage)',    status: 'operational' as EndpointStatus, region: 'us-east-1', bucket: 'barrett-financial-portal-files' },
  { name: 'Cognito User Pool',    status: 'operational' as EndpointStatus, region: 'us-east-1', pool: 'us-east-1_BFGPortal' },
  { name: 'AWS WAF',              status: 'operational' as EndpointStatus, region: 'us-east-1', scope: 'REGIONAL' },
  { name: 'CloudWatch',           status: 'operational' as EndpointStatus, region: 'us-east-1', logGroups: '/aws/lambda/*' },
  { name: 'AWS Textract',         status: 'degraded'    as EndpointStatus, region: 'us-east-1', note: 'Elevated latency' },
]

function Badge({ method }: { method: HttpMethod }) {
  return (
    <span style={{
      padding: '2px 8px', borderRadius: 0, fontSize: 11, fontWeight: 700,
      fontFamily: 'monospace', minWidth: 52, textAlign: 'center', display: 'inline-block',
      background: METHOD_COLORS[method] + '22',
      color: METHOD_COLORS[method],
      border: `1px solid ${METHOD_COLORS[method]}44`,
    }}>
      {method}
    </span>
  )
}

function StatusDot({ status }: { status: EndpointStatus }) {
  const color = STATUS_COLORS[status]
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, display: 'inline-block', boxShadow: status === 'operational' ? `0 0 6px ${color}88` : undefined }} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

export default function AWSApiTab() {
  const operationalCount = API_ENDPOINTS.filter(e => e.status === 'operational').length
  const degradedCount    = API_ENDPOINTS.filter(e => e.status === 'degraded').length

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24, alignItems: 'start' }}>
      {/* Endpoints */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600 }}>API Endpoints</h2>
          <div style={{ display: 'flex', gap: 12, fontSize: 12 }}>
            <span style={{ color: STATUS_COLORS.operational }}>● {operationalCount} Operational</span>
            {degradedCount > 0 && <span style={{ color: STATUS_COLORS.degraded }}>● {degradedCount} Degraded</span>}
          </div>
        </div>

        <div className="bfg-card" style={{ background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          {API_ENDPOINTS.map((ep, i) => (
            <div
              key={i}
              style={{
                display: 'grid',
                gridTemplateColumns: '70px 1fr auto auto',
                gap: 12,
                alignItems: 'center',
                padding: '13px 18px',
                borderBottom: i < API_ENDPOINTS.length - 1 ? '1px solid var(--border)' : 'none',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-blue-dim)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <Badge method={ep.method} />
              <div>
                <code style={{ fontSize: 12, color: 'var(--text-primary)', fontFamily: "'IBM Plex Mono', monospace" }}>{ep.path}</code>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{ep.description}</div>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                λ {ep.lambdaFunction}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
                <StatusDot status={ep.status} />
                {ep.avgLatencyMs != null && (
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{ep.avgLatencyMs}ms avg</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AWS Services sidebar */}
      <div>
        <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>AWS Services</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {AWS_SERVICES.map((svc, i) => (
            <div
              key={i}
              style={{
                background: 'var(--card-outer-bg)', border: '0.5px solid var(--border)',
                borderRadius: 'var(--radius-sm)', padding: '12px 14px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 500 }}>{svc.name}</span>
                <StatusDot status={svc.status} />
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {svc.region}
                {(svc as { runtime?: string }).runtime && ` · ${(svc as { runtime?: string }).runtime}`}
                {(svc as { engine?: string }).engine   && ` · ${(svc as { engine?: string }).engine}`}
                {(svc as { scope?: string }).scope     && ` · ${(svc as { scope?: string }).scope}`}
                {(svc as { note?: string }).note       && ` · ${(svc as { note?: string }).note}`}
              </div>
            </div>
          ))}
        </div>

        <div className="bfg-card" style={{ marginTop: 16, background: 'var(--card-outer-bg)', border: '0.5px solid var(--accent-blue-border)', borderRadius: 'var(--radius-sm)', padding: '12px 14px' }}>
          <div style={{ fontSize: 11, color: 'var(--accent-blue)', fontWeight: 600, marginBottom: 6 }}>CDK Stack Info</div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
            <div>DatabaseStack → Aurora Serverless v2</div>
            <div>StorageStack → S3 + lifecycle rules</div>
            <div>AuthStack → Cognito User Pool</div>
            <div>ApiStack → APIGW + Lambda + WAF</div>
          </div>
        </div>
      </div>
    </div>
  )
}

