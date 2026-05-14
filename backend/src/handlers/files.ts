import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { TextractClient, StartDocumentTextDetectionCommand, GetDocumentTextDetectionCommand } from '@aws-sdk/client-textract'
import * as XLSX from 'xlsx'
import { query, param } from '../utils/database'
import { ok, created, noContent, badRequest, notFound, serverError, optionsResponse } from '../utils/response'
import { randomUUID } from 'crypto'

const s3 = new S3Client({ region: process.env.AWS_REGION ?? 'us-east-1' })
const textract = new TextractClient({ region: process.env.AWS_REGION ?? 'us-east-1' })
const BUCKET = process.env.S3_BUCKET_NAME!

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  if (event.httpMethod === 'OPTIONS') return optionsResponse()

  const { httpMethod, resource, pathParameters, queryStringParameters } = event

  try {
    // GET /files/presigned-url
    if (httpMethod === 'GET' && resource === '/files/presigned-url') {
      const filename = queryStringParameters?.filename ?? `upload-${Date.now()}`
      const contentType = queryStringParameters?.contentType ?? 'application/octet-stream'
      const key = `uploads/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${randomUUID()}-${filename}`

      const command = new PutObjectCommand({ Bucket: BUCKET, Key: key, ContentType: contentType })
      const url = await getSignedUrl(s3, command, { expiresIn: 3600 })

      return ok({ url, key, expiresIn: 3600 })
    }

    // GET /files/export/{format}
    if (httpMethod === 'GET' && resource === '/files/export/{format}') {
      const format = pathParameters?.format as 'xlsx' | 'csv' | 'json' | 'pdf'
      if (!['xlsx', 'csv', 'json', 'pdf'].includes(format)) return badRequest('Invalid format. Use xlsx, csv, json, or pdf')

      const result = await query(`
        SELECT d.name AS department, dm.q1_revenue, dm.q2_revenue, dm.q3_revenue, dm.q4_revenue,
               dm.total_revenue, dm.expenses, dm.head_count
        FROM department_metrics dm
        JOIN departments d ON d.id = dm.department_id
        ORDER BY d.name
      `)

      switch (format) {
        case 'json':
          return ok({ exportedAt: new Date().toISOString(), departments: result.rows })

        case 'csv': {
          const headers = Object.keys(result.rows[0] ?? {})
          const csv = [
            headers.join(','),
            ...result.rows.map(r => headers.map(h => JSON.stringify(r[h] ?? '')).join(',')),
          ].join('\n')
          return { statusCode: 200, headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="export.csv"' }, body: csv }
        }

        case 'xlsx': {
          const ws = XLSX.utils.json_to_sheet(result.rows)
          const wb = XLSX.utils.book_new()
          XLSX.utils.book_append_sheet(wb, ws, 'Departments')
          const buf = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' })
          return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="export.xlsx"', 'Content-Encoding': 'base64' },
            body: buf,
            isBase64Encoded: true,
          }
        }

        default:
          return badRequest('PDF export: use /departments/{id}/reports endpoint')
      }
    }

    // POST /files/import/xlsx
    if (httpMethod === 'POST' && resource === '/files/import/xlsx') {
      if (!event.body) return badRequest('No file data in body')
      const buf = Buffer.from(event.body, event.isBase64Encoded ? 'base64' : 'utf8')
      const wb = XLSX.read(buf, { type: 'buffer' })
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(ws)

      const fileId = randomUUID()
      await query(
        'INSERT INTO file_records (id, name, type, size, status, raw_json) VALUES (:id, :name, :type, :size, :status, :raw)',
        [param('id', fileId), param('name', 'import.xlsx'), param('type', 'xlsx'), param('size', buf.length), param('status', 'processed'), param('raw', JSON.stringify(rows))]
      )

      return created({ fileId, rowCount: rows.length, preview: rows.slice(0, 5) })
    }

    // POST /files/import/csv
    if (httpMethod === 'POST' && resource === '/files/import/csv') {
      if (!event.body) return badRequest('No CSV data in body')
      const text = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body
      const lines = text.split('\n').filter(l => l.trim())
      const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''))
      const rows = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''))
        return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? '']))
      })

      const fileId = randomUUID()
      await query(
        'INSERT INTO file_records (id, name, type, size, status, raw_json) VALUES (:id, :name, :type, :size, :status, :raw)',
        [param('id', fileId), param('name', 'import.csv'), param('type', 'csv'), param('size', text.length), param('status', 'processed'), param('raw', JSON.stringify(rows))]
      )

      return created({ fileId, rowCount: rows.length, preview: rows.slice(0, 5) })
    }

    // POST /files/import/pdf  — triggers Textract
    if (httpMethod === 'POST' && resource === '/files/import/pdf') {
      const s3Key = JSON.parse(event.body ?? '{}').s3Key as string
      if (!s3Key) return badRequest('Provide s3Key of the already-uploaded PDF')

      const fileId = randomUUID()
      const textractJob = await textract.send(new StartDocumentTextDetectionCommand({
        DocumentLocation: { S3Object: { Bucket: BUCKET, Name: s3Key } },
        OutputConfig: { S3Bucket: BUCKET, S3Prefix: `textract-results/${fileId}/` },
      }))

      await query(
        'INSERT INTO file_records (id, name, type, size, status, textract_job_id, s3_key) VALUES (:id, :name, :type, :size, :status, :jobId, :s3key)',
        [param('id', fileId), param('name', s3Key.split('/').pop() ?? 'file.pdf'), param('type', 'pdf'), param('size', 0), param('status', 'processing'), param('jobId', textractJob.JobId ?? ''), param('s3key', s3Key)]
      )

      return created({ fileId, jobId: textractJob.JobId, status: 'processing', message: 'Textract job started. Poll /files/{fileId}/status for results.' })
    }

    // DELETE /files/{fileId}
    if (httpMethod === 'DELETE' && resource === '/files/{fileId}') {
      const fileId = pathParameters?.fileId
      if (!fileId) return badRequest('Missing fileId')

      const result = await query('SELECT s3_key FROM file_records WHERE id = :id', [param('id', fileId)])
      if (!result.rows.length) return notFound(`File ${fileId} not found`)

      const s3Key = result.rows[0].s3_key
      if (s3Key) {
        await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: s3Key }))
      }

      await query('DELETE FROM file_records WHERE id = :id', [param('id', fileId)])

      return noContent()
    }

    return notFound('Route not found')
  } catch (err) {
    return serverError(err)
  }
}
