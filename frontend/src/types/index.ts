export interface Department {
  id: number;
  name: string;
  code: string;
  orgFilter?: string; // Override org-column match value when Excel truncates the department name
}

export interface QuarterlyRevenue {
  quarter: string;
  revenue: number;
  expenses: number;
}

export interface DepartmentMetrics {
  departmentId: number;
  departmentName: string;
  q1Revenue: number;
  q2Revenue: number;
  q3Revenue: number;
  q4Revenue: number;
  totalRevenue: number;
  expenses: number;
  profitMargin: number;
  headCount: number;
  openPositions: number;
  quarterlyData: QuarterlyRevenue[];
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  resource: string;
  status: 'success' | 'failure' | 'pending' | 'processing';
  ipAddress: string;
  details?: string;
}

export type FileType = 'xlsx' | 'csv' | 'pdf' | 'json';

export interface FileRecord {
  id: string;
  name: string;
  type: FileType;
  size: number;
  uploadedAt: string;
  uploadedBy: string;
  status: 'processed' | 'processing' | 'failed';
  s3Key?: string;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';
export type EndpointStatus = 'operational' | 'degraded' | 'down';

export interface ApiEndpoint {
  method: HttpMethod;
  path: string;
  description: string;
  status: EndpointStatus;
  lambdaFunction: string;
  avgLatencyMs?: number;
}
