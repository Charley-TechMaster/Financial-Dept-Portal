import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { DepartmentMetrics } from '../types'

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function buildRows(metrics: DepartmentMetrics[]) {
  return metrics.map(m => ({
    Department: m.departmentName,
    'Head Count': m.headCount,
    'Open Positions': m.openPositions,
    'Q1 Revenue': m.q1Revenue,
    'Q2 Revenue': m.q2Revenue,
    'Q3 Revenue': m.q3Revenue,
    'Q4 Revenue': m.q4Revenue,
    'Total Revenue': m.totalRevenue,
    'Total Expenses': m.expenses,
    'Profit Margin %': m.profitMargin > 0 ? m.profitMargin.toFixed(1) : 'N/A',
  }))
}

export function exportXLSX(metrics: DepartmentMetrics[], filename = 'barrett_analytics') {
  const rows = buildRows(metrics)
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Department Metrics')

  // Add quarterly sheet
  const quarterlyRows = metrics.flatMap(m =>
    m.quarterlyData.map(q => ({
      Department: m.departmentName,
      Quarter: q.quarter,
      Revenue: q.revenue,
      Expenses: q.expenses,
    }))
  )
  const wsQ = XLSX.utils.json_to_sheet(quarterlyRows)
  XLSX.utils.book_append_sheet(wb, wsQ, 'Quarterly Revenue')

  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  triggerDownload(blob, `${filename}_${dateSuffix()}.xlsx`)
}

export function exportCSV(metrics: DepartmentMetrics[], filename = 'barrett_analytics') {
  const rows = buildRows(metrics)
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const csv = [
    headers.join(','),
    ...rows.map(r => headers.map(h => JSON.stringify((r as Record<string, unknown>)[h] ?? '')).join(',')),
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  triggerDownload(blob, `${filename}_${dateSuffix()}.csv`)
}

export function exportPDF(metrics: DepartmentMetrics[], filename = 'barrett_analytics') {
  const doc = new jsPDF({ orientation: 'landscape' })

  doc.setFillColor(13, 15, 20)
  doc.rect(0, 0, doc.internal.pageSize.width, doc.internal.pageSize.height, 'F')

  doc.setTextColor(74, 158, 255)
  doc.setFontSize(16)
  doc.setFont('helvetica', 'bold')
  doc.text('Barrett Financial Group', 14, 18)

  doc.setTextColor(200, 210, 230)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.text('Analytics Portal — Department Metrics Report', 14, 26)

  doc.setTextColor(136, 146, 164)
  doc.setFontSize(9)
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 33)

  const rows = buildRows(metrics)
  const headers = Object.keys(rows[0])
  const body = rows.map(r => headers.map(h => String((r as Record<string, unknown>)[h] ?? '')))

  autoTable(doc, {
    head: [headers],
    body,
    startY: 38,
    styles: {
      fillColor: [26, 30, 42],
      textColor: [232, 234, 246],
      lineColor: [37, 40, 54],
      fontSize: 8,
    },
    headStyles: {
      fillColor: [74, 158, 255],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: { fillColor: [33, 37, 54] },
  })

  doc.save(`${filename}_${dateSuffix()}.pdf`)
}

export function exportJSON(metrics: DepartmentMetrics[], filename = 'barrett_analytics') {
  const payload = {
    exportedAt: new Date().toISOString(),
    source: 'Barrett Financial Group Analytics Portal',
    departments: metrics,
  }
  const json = JSON.stringify(payload, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  triggerDownload(blob, `${filename}_${dateSuffix()}.json`)
}

function dateSuffix() {
  return new Date().toISOString().slice(0, 10)
}
