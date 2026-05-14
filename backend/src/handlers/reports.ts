import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import * as XLSX from 'xlsx'
import { query, param } from '../utils/database'
import { ok, badRequest, notFound, serverError, optionsResponse } from '../utils/response'
import { randomUUID } from 'crypto'

const s3 = new S3Client({ region: process.env.AWS_REGION ?? 'us-east-1' })
const BUCKET = process.env.S3_BUCKET_NAME!

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  if (event.httpMethod === 'OPTIONS') return optionsResponse()

  try {
    const departmentId = parseInt(event.pathParameters?.id ?? '0', 10)
    if (!departmentId) return badRequest('Invalid department id')

    const body = JSON.parse(event.body ?? '{}') as {
      startDate?: string
      endDate?: string
      format?: string
    }

    const format = body.format ?? 'xlsx'
    if (!['xlsx', 'csv', 'json', 'pdf'].includes(format)) return badRequest('Invalid format')

    const deptResult = await query('SELECT name FROM departments WHERE id = :id', [param('id', departmentId)])
    if (!deptResult.rows.length) return notFound(`Department ${departmentId} not found`)
    const deptName = deptResult.rows[0].name as string

    const metricsResult = await query(`
      SELECT quarter, revenue, expenses, head_count
      FROM department_metrics
      WHERE department_id = :id
        AND (:start IS NULL OR period_start >= :start::date)
        AND (:end IS NULL OR period_end <= :end::date)
      ORDER BY quarter
    `, [
      param('id', departmentId),
      param('start', body.startDate ?? null),
      param('end', body.endDate ?? null),
    ])

    const reportId = randomUUID()
    const s3Key = `reports/${departmentId}/${reportId}.${format}`
    let contentType = 'application/json'
    let reportBody: string | Buffer

    switch (format) {
      case 'json': {
        contentType = 'application/json'
        reportBody = JSON.stringify({ department: deptName, generatedAt: new Date().toISOString(), metrics: metricsResult.rows })
        break
      }
      case 'csv': {
        contentType = 'text/csv'
        const headers = ['Quarter', 'Revenue', 'Expenses', 'Head Count']
        const rows = metricsResult.rows.map(r => [r.quarter, r.revenue, r.expenses, r.head_count].join(','))
        reportBody = [headers.join(','), ...rows].join('\n')
        break
      }
      case 'xlsx': {
        contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        const ws = XLSX.utils.json_to_sheet(metricsResult.rows)
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, deptName)
        reportBody = Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }))
        break
      }
      default:
        return badRequest('PDF generation not supported in this endpoint')
    }

    await s3.send(new PutObjectCommand({
      Bucket: BUCKET,
      Key: s3Key,
      Body: reportBody,
      ContentType: contentType,
      Metadata: { departmentId: String(departmentId), department: deptName, generatedAt: new Date().toISOString() },
    }))

    return ok({ reportId, s3Key, department: deptName, format, generatedAt: new Date().toISOString() })
  } catch (err) {
    return serverError(err)
  }
}
