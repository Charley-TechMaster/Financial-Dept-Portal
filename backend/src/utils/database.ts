import { RDSDataClient, ExecuteStatementCommand, type ExecuteStatementCommandInput, type Field } from '@aws-sdk/client-rds-data'

const client = new RDSDataClient({ region: process.env.AWS_REGION ?? 'us-east-1' })

const DB_CONFIG = {
  resourceArn: process.env.DB_CLUSTER_ARN!,
  secretArn: process.env.DB_SECRET_ARN!,
  database: 'barrett_portal',
}

export interface QueryResult {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rows: Record<string, any>[]
  numberOfRecordsUpdated?: number
}

export async function query(sql: string, parameters: ExecuteStatementCommandInput['parameters'] = []): Promise<QueryResult> {
  const command = new ExecuteStatementCommand({
    ...DB_CONFIG,
    sql,
    parameters,
    includeResultMetadata: true,
  })

  const result = await client.send(command)

  if (!result.records || !result.columnMetadata) {
    return { rows: [], numberOfRecordsUpdated: result.numberOfRecordsUpdated }
  }

  const columns = result.columnMetadata.map(c => c.name ?? '')

  const rows = result.records.map(record =>
    Object.fromEntries(
      record.map((field: Field, i) => [columns[i], extractFieldValue(field)])
    )
  )

  return { rows, numberOfRecordsUpdated: result.numberOfRecordsUpdated }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractFieldValue(field: Field): any {
  if (field.stringValue !== undefined) return field.stringValue
  if (field.longValue !== undefined)   return field.longValue
  if (field.doubleValue !== undefined) return field.doubleValue
  if (field.booleanValue !== undefined) return field.booleanValue
  if (field.blobValue !== undefined)   return field.blobValue
  if (field.isNull)                    return null
  return null
}

export function param(name: string, value: string | number | boolean | null) {
  if (typeof value === 'string')  return { name, value: { stringValue: value } }
  if (typeof value === 'number')  return Number.isInteger(value) ? { name, value: { longValue: value } } : { name, value: { doubleValue: value } }
  if (typeof value === 'boolean') return { name, value: { booleanValue: value } }
  return { name, value: { isNull: true } }
}
