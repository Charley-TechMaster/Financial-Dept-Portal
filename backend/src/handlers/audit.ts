import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import { CloudWatchLogsClient, FilterLogEventsCommand } from '@aws-sdk/client-cloudwatch-logs'
import { ok, serverError, optionsResponse } from '../utils/response'

const cwClient = new CloudWatchLogsClient({ region: process.env.AWS_REGION ?? 'us-east-1' })

const LOG_GROUP = process.env.AUDIT_LOG_GROUP ?? '/barrett-portal/audit'

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  if (event.httpMethod === 'OPTIONS') return optionsResponse()

  try {
    const limit = parseInt(event.queryStringParameters?.limit ?? '50', 10)
    const statusFilter = event.queryStringParameters?.status

    const command = new FilterLogEventsCommand({
      logGroupName: LOG_GROUP,
      limit: Math.min(limit, 200),
      filterPattern: statusFilter ? `"${statusFilter}"` : undefined,
      startTime: Date.now() - 7 * 24 * 60 * 60 * 1000, // last 7 days
    })

    const result = await cwClient.send(command)

    const logs = (result.events ?? []).map(e => {
      try {
        const parsed = JSON.parse(e.message ?? '{}')
        return {
          id: e.eventId ?? `log-${Date.now()}`,
          timestamp: new Date(e.timestamp ?? Date.now()).toISOString(),
          ...parsed,
        }
      } catch {
        return {
          id: e.eventId ?? `log-${Date.now()}`,
          timestamp: new Date(e.timestamp ?? Date.now()).toISOString(),
          message: e.message,
          status: 'unknown',
        }
      }
    })

    return ok(logs)
  } catch (err) {
    return serverError(err)
  }
}
