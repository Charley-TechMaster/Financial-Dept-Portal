import type { Department, AuditLog, FileRecord, ApiEndpoint } from '../types'

export const DEPARTMENTS: Department[] = [
  { id: 1,  name: 'Administration',       code: 'ADMIN' },
  { id: 2,  name: 'Business Intelligence', code: 'BI', orgFilter: '200 Business Intelli' },
  { id: 3,  name: 'Compliance',           code: 'COMP'  },
  { id: 4,  name: 'Corporate Origin',     code: 'CORP'  },
  { id: 5,  name: 'Correspondent',        code: 'CORR'  },
  { id: 6,  name: 'LOA Team',             code: 'LOA'   },
  { id: 7,  name: 'Human Resources',      code: 'HR'    },
  { id: 8,  name: 'Marketing',            code: 'MKT'   },
  { id: 9,  name: 'Payroll',              code: 'PAY'   },
  { id: 10, name: 'Processing',           code: 'PROC', orgFilter: '1000 Processing' },
  { id: 11, name: 'Recruiting',           code: 'REC'   },
  { id: 12, name: 'Sales',               code: 'SALES' },
  { id: 13, name: 'Barrett Real Estate',  code: 'BRE'   },
]

export const AUDIT_LOGS: AuditLog[] = [
  { id: 'log-001', timestamp: '2025-04-29T09:14:22Z', user: 'charley@barrettfinancial.com', action: 'EXPORT_DATA',    resource: '/files/export/xlsx',           status: 'success',  ipAddress: '10.0.1.45' },
  { id: 'log-002', timestamp: '2025-04-29T09:02:11Z', user: 'charley@barrettfinancial.com', action: 'LOGIN',          resource: '/auth/login',                   status: 'success',  ipAddress: '10.0.1.45' },
  { id: 'log-003', timestamp: '2025-04-29T08:47:33Z', user: 'admin@barrettfinancial.com',   action: 'UPDATE_PERM',    resource: '/users/u-123/permissions',      status: 'success',  ipAddress: '10.0.0.12' },
  { id: 'log-004', timestamp: '2025-04-29T08:31:05Z', user: 'david.chen@barrettfinancial.com', action: 'IMPORT_FILE', resource: '/files/import/csv',            status: 'success',  ipAddress: '10.0.2.67' },
  { id: 'log-005', timestamp: '2025-04-29T08:15:44Z', user: 'rachel.torres@barrettfinancial.com', action: 'VIEW_REPORT', resource: '/departments/3/metrics',   status: 'success',  ipAddress: '10.0.3.89' },
  { id: 'log-006', timestamp: '2025-04-29T07:58:12Z', user: 'unknown',                       action: 'LOGIN',          resource: '/auth/login',                   status: 'failure',  ipAddress: '185.220.101.33', details: 'Invalid credentials - blocked by WAF' },
  { id: 'log-007', timestamp: '2025-04-29T07:44:28Z', user: 'lisa.park@barrettfinancial.com', action: 'GEN_REPORT',  resource: '/departments/5/reports',        status: 'success',  ipAddress: '10.0.1.78' },
  { id: 'log-008', timestamp: '2025-04-29T07:30:55Z', user: 'marcus@barrettfinancial.com',   action: 'IMPORT_FILE',   resource: '/files/import/xlsx',            status: 'processing', ipAddress: '10.0.1.23' },
  { id: 'log-009', timestamp: '2025-04-29T07:15:01Z', user: 'admin@barrettfinancial.com',   action: 'DELETE_FILE',    resource: '/files/file-abc-123',           status: 'success',  ipAddress: '10.0.0.12' },
  { id: 'log-010', timestamp: '2025-04-29T06:58:44Z', user: 'robert.kim@barrettfinancial.com', action: 'VIEW_DEPT',  resource: '/departments/10/metrics',       status: 'success',  ipAddress: '10.0.4.11' },
  { id: 'log-011', timestamp: '2025-04-28T17:44:12Z', user: 'chris.barrett@barrettfinancial.com', action: 'EXPORT_DATA', resource: '/files/export/pdf',         status: 'success',  ipAddress: '10.0.1.99' },
  { id: 'log-012', timestamp: '2025-04-28T17:22:09Z', user: 'system',                        action: 'SCHEDULED_BACKUP', resource: 's3://barrett-portal-files', status: 'success',  ipAddress: '10.0.0.1' },
  { id: 'log-013', timestamp: '2025-04-28T16:45:33Z', user: 'david.chen@barrettfinancial.com', action: 'IMPORT_FILE', resource: '/files/import/pdf',           status: 'failure',   ipAddress: '10.0.2.67', details: 'Textract job failed: file too large' },
  { id: 'log-014', timestamp: '2025-04-28T16:12:00Z', user: 'nicole.barrett@barrettfinancial.com', action: 'VIEW_DEPT', resource: '/departments/13/metrics',  status: 'success',  ipAddress: '10.0.5.44' },
  { id: 'log-015', timestamp: '2025-04-28T15:30:17Z', user: 'angela.davis@barrettfinancial.com', action: 'UPDATE_PERM', resource: '/users/u-456/permissions',  status: 'success',  ipAddress: '10.0.1.55' },
]

export const FILE_RECORDS: FileRecord[] = [
  { id: 'file-001', name: 'Q1_2025_Financial_Report.xlsx', type: 'xlsx', size: 245760,  uploadedAt: '2025-04-15T10:22:00Z', uploadedBy: 'charley@barrettfinancial.com', status: 'processed', s3Key: 'uploads/2025/04/Q1_2025_Financial_Report.xlsx' },
  { id: 'file-002', name: 'Sales_Pipeline_April.csv',      type: 'csv',  size: 82944,   uploadedAt: '2025-04-22T14:05:00Z', uploadedBy: 'chris.barrett@barrettfinancial.com', status: 'processed', s3Key: 'uploads/2025/04/Sales_Pipeline_April.csv' },
  { id: 'file-003', name: 'Compliance_Audit_2025.pdf',     type: 'pdf',  size: 1572864, uploadedAt: '2025-04-25T09:30:00Z', uploadedBy: 'rachel.torres@barrettfinancial.com', status: 'processed', s3Key: 'uploads/2025/04/Compliance_Audit_2025.pdf' },
  { id: 'file-004', name: 'Employee_Data_Export.csv',      type: 'csv',  size: 51200,   uploadedAt: '2025-04-28T11:45:00Z', uploadedBy: 'angela.davis@barrettfinancial.com', status: 'processed', s3Key: 'uploads/2025/04/Employee_Data_Export.csv' },
  { id: 'file-005', name: 'Processing_Metrics_Q1.xlsx',    type: 'xlsx', size: 163840,  uploadedAt: '2025-04-29T07:30:00Z', uploadedBy: 'marcus@barrettfinancial.com', status: 'processing', s3Key: 'uploads/2025/04/Processing_Metrics_Q1.xlsx' },
  { id: 'file-006', name: 'Real_Estate_Portfolio.json',    type: 'json', size: 32768,   uploadedAt: '2025-04-29T08:12:00Z', uploadedBy: 'nicole.barrett@barrettfinancial.com', status: 'processed', s3Key: 'uploads/2025/04/Real_Estate_Portfolio.json' },
]

export const API_ENDPOINTS: ApiEndpoint[] = [
  { method: 'GET',    path: '/departments',                  description: 'List all 13 departments',                     status: 'operational', lambdaFunction: 'departments-handler',  avgLatencyMs: 45  },
  { method: 'GET',    path: '/departments/{id}/metrics',     description: 'Return KPIs for a specific department',        status: 'operational', lambdaFunction: 'departments-handler',  avgLatencyMs: 67  },
  { method: 'POST',   path: '/departments/{id}/reports',     description: 'Generate a report, store in S3',               status: 'operational', lambdaFunction: 'reports-handler',      avgLatencyMs: 312 },
  { method: 'GET',    path: '/audit/logs',                   description: 'Return CloudWatch log stream for portal',      status: 'operational', lambdaFunction: 'audit-handler',        avgLatencyMs: 89  },
  { method: 'PUT',    path: '/users/{id}/permissions',       description: 'Update Cognito user group membership',         status: 'operational', lambdaFunction: 'users-handler',        avgLatencyMs: 134 },
  { method: 'POST',   path: '/files/import/xlsx',            description: 'Parse Excel via SheetJS, store in RDS',        status: 'operational', lambdaFunction: 'files-handler',        avgLatencyMs: 890 },
  { method: 'POST',   path: '/files/import/csv',             description: 'Parse CSV, store in RDS',                      status: 'operational', lambdaFunction: 'files-handler',        avgLatencyMs: 245 },
  { method: 'POST',   path: '/files/import/pdf',             description: 'Trigger AWS Textract job, store in S3',        status: 'degraded',    lambdaFunction: 'files-handler',        avgLatencyMs: 2100 },
  { method: 'GET',    path: '/files/export/{format}',        description: 'Export data as xlsx, csv, pdf, or json',       status: 'operational', lambdaFunction: 'files-handler',        avgLatencyMs: 567 },
  { method: 'GET',    path: '/files/presigned-url',          description: 'Return S3 pre-signed upload URL',              status: 'operational', lambdaFunction: 'files-handler',        avgLatencyMs: 78  },
  { method: 'DELETE', path: '/files/{fileId}',               description: 'Remove file from S3 and RDS record',           status: 'operational', lambdaFunction: 'files-handler',        avgLatencyMs: 123 },
]
