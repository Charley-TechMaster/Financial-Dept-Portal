import * as XLSX from 'xlsx'
import type { SheetData } from '../context/ProcessingContext'

export const CHART_COLORS = ['#4a9eff', '#2dd4bf', '#fbbf24', '#4ade80', '#f87171']

export function detectColumn(headers: string[], ...candidates: string[]): string | null {
  const lower = headers.map(h => h.toLowerCase().trim())
  for (const c of candidates) {
    const idx = lower.indexOf(c.toLowerCase().trim())
    if (idx >= 0) return headers[idx]
  }
  for (const c of candidates) {
    const cl = c.toLowerCase()
    const idx = lower.findIndex(h => h.includes(cl) || cl.includes(h))
    if (idx >= 0) return headers[idx]
  }
  return null
}

export function getNumericColumns(data: SheetData): string[] {
  if (!data.rows.length) return []
  return data.headers.filter(h => {
    const sample = data.rows.slice(0, Math.min(5, data.rows.length))
    return sample.some(r => r[h] !== '' && r[h] !== null && !isNaN(Number(r[h])))
  })
}

export function toNumber(val: unknown): number {
  if (val instanceof Date) return val.getTime()
  const n = Number(String(val ?? '').replace(/[$,%]/g, ''))
  return isNaN(n) ? 0 : n
}

export function sum(data: SheetData, col: string): number {
  return data.rows.reduce((s, r) => s + toNumber(r[col]), 0)
}

export function avg(data: SheetData, col: string): number {
  if (!data.rows.length) return 0
  return sum(data, col) / data.rows.length
}

export function getUniqueValues(data: SheetData, col: string): string[] {
  return [...new Set(data.rows.map(r => String(r[col] ?? '')))]
}

export function prepareChartData(
  data: SheetData,
  xKey: string,
  yKeys: string[],
): Record<string, string | number>[] {
  return data.rows.map(row => {
    const entry: Record<string, string | number> = { [xKey]: String(row[xKey] ?? '') }
    for (const k of yKeys) entry[k] = toNumber(row[k])
    return entry
  })
}

export function fmtCurrency(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`
  if (Math.abs(n) >= 1_000)     return `$${(n / 1_000).toFixed(0)}K`
  return `$${n.toFixed(0)}`
}

export function fmtNumber(n: number): string {
  return n.toLocaleString('en-US', { maximumFractionDigits: 1 })
}

export function exportSheetXLSX(data: SheetData, filename: string) {
  const ws = XLSX.utils.json_to_sheet(data.rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, data.name || 'Data')
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  triggerDownload(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${filename}.xlsx`,
  )
}

export function exportSheetCSV(data: SheetData, filename: string) {
  if (!data.rows.length) return
  const csv = [
    data.headers.join(','),
    ...data.rows.map(r => data.headers.map(h => JSON.stringify(r[h] ?? '')).join(',')),
  ].join('\n')
  triggerDownload(new Blob([csv], { type: 'text/csv' }), `${filename}.csv`)
}

function triggerDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
