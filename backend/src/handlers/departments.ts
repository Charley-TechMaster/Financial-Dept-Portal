import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import { query, param } from '../utils/database'
import { ok, notFound, serverError, optionsResponse } from '../utils/response'

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  if (event.httpMethod === 'OPTIONS') return optionsResponse()

  const { httpMethod, resource, pathParameters } = event

  try {
    // GET /departments
    if (httpMethod === 'GET' && resource === '/departments') {
      const result = await query(`
        SELECT id, name, code, head_count, budget, ytd_spend, status, manager
        FROM departments
        ORDER BY name
      `)
      return ok(result.rows.map(r => ({
        id: r.id, name: r.name, code: r.code,
        headCount: r.head_count, budget: r.budget,
        ytdSpend: r.ytd_spend, status: r.status, manager: r.manager,
      })))
    }

    // GET /departments/{id}/metrics
    if (httpMethod === 'GET' && resource === '/departments/{id}/metrics') {
      const id = parseInt(pathParameters?.id ?? '0', 10)
      if (!id) return notFound('Invalid department id')

      const deptResult = await query('SELECT * FROM departments WHERE id = :id', [param('id', id)])
      if (!deptResult.rows.length) return notFound(`Department ${id} not found`)

      const metricsResult = await query(`
        SELECT
          d.id AS department_id, d.name AS department_name,
          COALESCE(SUM(CASE WHEN r.quarter = 'Q1' THEN r.revenue END), 0) AS q1_revenue,
          COALESCE(SUM(CASE WHEN r.quarter = 'Q2' THEN r.revenue END), 0) AS q2_revenue,
          COALESCE(SUM(CASE WHEN r.quarter = 'Q3' THEN r.revenue END), 0) AS q3_revenue,
          COALESCE(SUM(CASE WHEN r.quarter = 'Q4' THEN r.revenue END), 0) AS q4_revenue,
          COALESCE(SUM(r.revenue), 0) AS total_revenue,
          d.budget AS expenses,
          d.head_count,
          COALESCE(
            (SELECT COUNT(*) FROM job_openings jo WHERE jo.department_id = d.id AND jo.status = 'open'),
            0
          ) AS open_positions
        FROM departments d
        LEFT JOIN revenue_records r ON r.department_id = d.id AND r.year = EXTRACT(YEAR FROM NOW())
        WHERE d.id = :id
        GROUP BY d.id, d.name, d.budget, d.head_count
      `, [param('id', id)])

      if (!metricsResult.rows.length) return notFound(`Metrics for department ${id} not found`)
      const m = metricsResult.rows[0]

      const totalRevenue = Number(m.total_revenue)
      const expenses = Number(m.expenses)
      const profitMargin = expenses > 0 && totalRevenue > 0
        ? parseFloat((((totalRevenue - expenses) / totalRevenue) * 100).toFixed(1))
        : 0

      return ok({
        departmentId: m.department_id,
        departmentName: m.department_name,
        q1Revenue: Number(m.q1_revenue),
        q2Revenue: Number(m.q2_revenue),
        q3Revenue: Number(m.q3_revenue),
        q4Revenue: Number(m.q4_revenue),
        totalRevenue,
        expenses,
        profitMargin,
        headCount: Number(m.head_count),
        openPositions: Number(m.open_positions),
      })
    }

    return notFound('Route not found')
  } catch (err) {
    return serverError(err)
  }
}
