import type { APIGatewayProxyResult } from 'aws-lambda'

const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Amz-Date,X-Api-Key',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
}

export function ok(body: unknown): APIGatewayProxyResult {
  return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(body) }
}

export function created(body: unknown): APIGatewayProxyResult {
  return { statusCode: 201, headers: CORS_HEADERS, body: JSON.stringify(body) }
}

export function noContent(): APIGatewayProxyResult {
  return { statusCode: 204, headers: CORS_HEADERS, body: '' }
}

export function badRequest(message: string): APIGatewayProxyResult {
  return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: message }) }
}

export function notFound(message = 'Not found'): APIGatewayProxyResult {
  return { statusCode: 404, headers: CORS_HEADERS, body: JSON.stringify({ error: message }) }
}

export function serverError(err: unknown): APIGatewayProxyResult {
  const message = err instanceof Error ? err.message : String(err)
  console.error('Lambda error:', err)
  return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Internal server error', detail: message }) }
}

export function optionsResponse(): APIGatewayProxyResult {
  return { statusCode: 200, headers: CORS_HEADERS, body: '' }
}
