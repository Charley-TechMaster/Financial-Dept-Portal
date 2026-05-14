import * as XLSX from 'xlsx'
import type { EmployeeRecord, LaborRecord, EarningsRecord, TurnoverRecord } from '../types/pipeline'

function norm(s: string): string {
  return String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

function findCol(headers: string[], ...patterns: string[]): string | undefined {
  for (const pattern of patterns) {
    const n = norm(pattern)
    const exact = headers.find(h => norm(h) === n)
    if (exact) return exact
    const partial = headers.find(h => norm(h).includes(n) || n.includes(norm(h)))
    if (partial) return partial
  }
  return undefined
}

function num(val: unknown): number {
  if (val === null || val === undefined || val === '') return 0
  const n = typeof val === 'number' ? val : parseFloat(String(val).replace(/[$,%\s]/g, ''))
  return isNaN(n) ? 0 : n
}

function str(val: unknown): string {
  return String(val ?? '').trim()
}

function toISODate(val: unknown): string {
  if (!val) return ''
  if (val instanceof Date) return val.toISOString().split('T')[0]
  if (typeof val === 'number') {
    const d = new Date(Math.round((val - 25569) * 86400 * 1000))
    return d.toISOString().split('T')[0]
  }
  const d = new Date(String(val))
  return isNaN(d.getTime()) ? String(val) : d.toISOString().split('T')[0]
}

function resolveDataSheet(workbook: XLSX.WorkBook): string {
  return (
    workbook.SheetNames.find(n => n.toLowerCase() === 'data') ??
    (workbook.Sheets[workbook.SheetNames[1]] !== undefined ? workbook.SheetNames[1] : workbook.SheetNames[0])
  )
}

export async function parseFirstSheet(file: File): Promise<Record<string, unknown>[]> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' })
  const sheetName = resolveDataSheet(workbook)

  console.log(`[SheetJS] "${file.name}": available sheets: [${workbook.SheetNames.join(', ')}] — using "${sheetName}"`)

  const worksheet = workbook.Sheets[sheetName]
  const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    raw: false,
    defval: '',
    blankrows: false,
  })

  console.log(`[SheetJS] "${sheetName}": ${jsonData.length} rows parsed`)
  if (jsonData.length > 0) {
    console.log('[SheetJS] Column headers:', Object.keys(jsonData[0]))
    console.log('[SheetJS] First row:', JSON.stringify(jsonData[0]))
    console.log('[SheetJS] Second row:', JSON.stringify(jsonData[1]))
    console.log('[SheetJS] Third row:', JSON.stringify(jsonData[2]))
  } else {
    console.warn('[SheetJS] 0 rows returned — file may be empty or the header row was not found')
  }
  return jsonData
}

// Reads the Data sheet with raw: true so Excel serial date numbers are preserved
// as plain numbers (rather than being auto-formatted to strings).
export async function parseFirstSheetRaw(file: File): Promise<Record<string, unknown>[]> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' })
  const sheetName = resolveDataSheet(workbook)

  console.log(`[SheetJS-raw] "${file.name}": sheets: [${workbook.SheetNames.join(', ')}] — using "${sheetName}"`)

  const worksheet = workbook.Sheets[sheetName]
  const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    raw: true,      // keep serial dates as numbers
    defval: null,
    blankrows: false,
  })

  console.log(`[SheetJS-raw] "${sheetName}": ${jsonData.length} rows`)
  if (jsonData.length > 0) {
    console.log('[SheetJS-raw] Headers:', Object.keys(jsonData[0]))
    console.log('[SheetJS-raw] First row:', JSON.stringify(jsonData[0]))
  }
  return jsonData
}

export async function parseEmployeeListing(file: File): Promise<EmployeeRecord[]> {
  const rows = await parseFirstSheet(file)
  if (!rows.length) return []
  const headers = Object.keys(rows[0])

  console.log('[Parser] Employee Listing - raw headers:', headers)

  const colId   = findCol(headers, 'Employee ID', 'Emp ID', 'EmployeeID', 'ID')
  const colName = findCol(headers, 'Full name', 'Full Name', 'Employee Name', 'Name', 'Employee')
  const colOrg1 = findCol(headers, 'Organization (level 1)', 'Organization (Level 1)', 'Org level 1', 'Org Level 1', 'Organization level 1', 'Organization Level 1', 'Department')
  const colOrg2 = findCol(headers, 'Organization (level 2)', 'Organization (Level 2)', 'Org level 2', 'Org Level 2', 'Organization level 2', 'Organization Level 2', 'Sub-team', 'Team')
  const colPos  = findCol(headers, 'Position', 'Job Title', 'Title', 'Role')
  const colSup  = findCol(headers, 'Supervisor', 'Manager', 'Reports To', 'Direct Manager')

  console.log('[Parser] Employee Listing - column mapping:', { colId, colName, colOrg1, colOrg2, colPos, colSup })
  if (rows.length > 0) console.log('[Parser] Employee Listing - first raw row:', rows[0])

  return rows
    .map(r => ({
      employeeId: str(colId   ? r[colId]   : ''),
      name:       str(colName ? r[colName] : ''),
      orgLevel1:  str(colOrg1 ? r[colOrg1] : ''),
      orgLevel2:  str(colOrg2 ? r[colOrg2] : ''),
      position:   str(colPos  ? r[colPos]  : ''),
      supervisor: str(colSup  ? r[colSup]  : ''),
    }))
    .filter(r => r.name || r.employeeId)
}

export async function parseLaborDistribution(file: File): Promise<LaborRecord[]> {
  const rows = await parseFirstSheet(file)
  if (!rows.length) return []
  const headers = Object.keys(rows[0])

  console.log('[Parser] Labor Distribution - raw headers:', headers)
  if (rows.length > 0) console.log('[Parser] Labor Distribution - first raw row:', rows[0])

  const colId    = findCol(headers, 'Employee ID', 'Emp ID', 'EmployeeID', 'ID')
  const colName  = findCol(headers, 'Employee Name', 'Full name', 'Full Name', 'Name')
  const colOrg1  = findCol(headers, 'Organization (level 1)', 'Organization (Level 1)', 'Org level 1', 'Org Level 1', 'Department')
  const colSal   = findCol(headers, 'Salary Earnings', 'Salary', 'Regular Salary', 'Salary Earn')
  const colBonus = findCol(headers, 'Bonus')
  const colTax   = findCol(headers, 'Employer Taxes', 'ER Taxes', 'Employer Tax', 'ER Tax')
  const colComm  = findCol(headers, 'Commission', 'Comm')
  const colHrly  = findCol(headers, 'Hourly Earnings', 'Regular Hourly', 'Hourly', 'Hourly Earn')
  const colOT    = findCol(headers, 'Overtime', 'Overtime Earn', 'OT')
  const colPTO   = findCol(headers, 'Paid Time Off', 'PTO', 'Vacation')
  const colExp   = findCol(headers, 'Expenses', 'Expense', 'Reimbursements')
  const colNEC   = findCol(headers, '1099-NEC', '1099 NEC', 'NEC', '1099')
  const colSick  = findCol(headers, 'Sick', 'Sick Pay', 'Sick Leave')
  const colHol   = findCol(headers, 'Holiday', 'Holiday Pay')

  console.log('[Parser] Labor Distribution - column mapping:', {
    colId, colName, colOrg1, colSal, colBonus, colTax, colComm, colHrly, colOT, colPTO, colExp, colNEC, colSick, colHol,
  })

  return rows
    .map(r => ({
      employeeId:     str(colId    ? r[colId]    : ''),
      name:           str(colName  ? r[colName]  : ''),
      orgLevel1:      str(colOrg1  ? r[colOrg1]  : ''),
      salaryEarnings: num(colSal   ? r[colSal]   : 0),
      bonus:          num(colBonus ? r[colBonus] : 0),
      employerTaxes:  num(colTax   ? r[colTax]   : 0),
      commission:     num(colComm  ? r[colComm]  : 0),
      hourlyEarnings: num(colHrly  ? r[colHrly]  : 0),
      overtime:       num(colOT    ? r[colOT]    : 0),
      pto:            num(colPTO   ? r[colPTO]   : 0),
      expenses:       num(colExp   ? r[colExp]   : 0),
      nec1099:        num(colNEC   ? r[colNEC]   : 0),
      sick:           num(colSick  ? r[colSick]  : 0),
      holiday:        num(colHol   ? r[colHol]   : 0),
    }))
    .filter(r => r.name || r.employeeId)
}

export async function parseEarningsBlended(file: File): Promise<EarningsRecord[]> {
  const rows = await parseFirstSheet(file)
  if (!rows.length) return []
  const headers = Object.keys(rows[0])

  const colId      = findCol(headers, 'Employee ID', 'Emp ID', 'EmployeeID', 'ID')
  const colName    = findCol(headers, 'Employee Name', 'Full Name', 'Name')
  const colPayItem = findCol(headers, 'Pay Item Name', 'Pay Item', 'Earning Code', 'Earnings Code', 'Pay Code')
  const colHours   = findCol(headers, 'Earnings Hours', 'Hours', 'Earn Hours')
  const colAmount  = findCol(headers, 'Earnings Amount', 'Amount', 'Earn Amount', 'Earnings')
  const colDate    = findCol(headers, 'Check Date', 'Pay Date', 'Payment Date', 'Date')
  const colCheck   = findCol(headers, 'Check Number', 'Check #', 'Check No', 'Check Num', 'CheckNumber')

  return rows
    .map(r => ({
      employeeId:     str(colId      ? r[colId]      : ''),
      name:           str(colName    ? r[colName]    : ''),
      payItemName:    str(colPayItem ? r[colPayItem] : ''),
      earningsHours:  num(colHours   ? r[colHours]   : 0),
      earningsAmount: num(colAmount  ? r[colAmount]  : 0),
      checkDate:      toISODate(colDate ? r[colDate] : ''),
      checkNumber:    str(colCheck   ? r[colCheck]   : ''),
    }))
    .filter(r => r.name || r.employeeId)
}

export async function parseHiringTurnover(file: File): Promise<TurnoverRecord[]> {
  const rows = await parseFirstSheet(file)
  return transformTurnoverRows(rows)
}

// ── Synchronous row transformers ──────────────────────────────────────────────
// Used by DataPipelineContext to convert raw IDB rows (original Excel column
// names) into typed records without re-reading the file.

export function transformEmployeeRows(rows: Record<string, unknown>[]): EmployeeRecord[] {
  if (!rows.length) return []
  const headers = Object.keys(rows[0])
  const colId   = findCol(headers, 'Employee ID', 'Emp ID', 'EmployeeID', 'ID')
  const colName = findCol(headers, 'Full name', 'Full Name', 'Employee Name', 'Name', 'Employee')
  const colOrg1 = findCol(headers, 'Organization (level 1)', 'Organization (Level 1)', 'Org level 1', 'Org Level 1', 'Organization level 1', 'Organization Level 1', 'Department')
  const colOrg2 = findCol(headers, 'Organization (level 2)', 'Organization (Level 2)', 'Org level 2', 'Org Level 2', 'Sub-team', 'Team')
  const colPos  = findCol(headers, 'Position', 'Job Title', 'Title', 'Role')
  const colSup  = findCol(headers, 'Supervisor', 'Manager', 'Reports To', 'Direct Manager')
  return rows
    .map(r => ({
      employeeId: str(colId   ? r[colId]   : ''),
      name:       str(colName ? r[colName] : ''),
      orgLevel1:  str(colOrg1 ? r[colOrg1] : ''),
      orgLevel2:  str(colOrg2 ? r[colOrg2] : ''),
      position:   str(colPos  ? r[colPos]  : ''),
      supervisor: str(colSup  ? r[colSup]  : ''),
    }))
    .filter(r => r.name || r.employeeId)
}

export function transformLaborRows(rows: Record<string, unknown>[]): LaborRecord[] {
  if (!rows.length) return []
  const headers = Object.keys(rows[0])
  const colId    = findCol(headers, 'Employee ID', 'Emp ID', 'EmployeeID', 'ID')
  const colName  = findCol(headers, 'Employee Name', 'Full name', 'Full Name', 'Name')
  const colOrg1  = findCol(headers, 'Organization (level 1)', 'Organization (Level 1)', 'Org level 1', 'Org Level 1', 'Department')
  const colSal   = findCol(headers, 'Salary Earnings', 'Salary', 'Regular Salary', 'Salary Earn')
  const colBonus = findCol(headers, 'Bonus')
  const colTax   = findCol(headers, 'Employer Taxes', 'ER Taxes', 'Employer Tax', 'ER Tax')
  const colComm  = findCol(headers, 'Commission', 'Comm')
  const colHrly  = findCol(headers, 'Hourly Earnings', 'Regular Hourly', 'Hourly', 'Hourly Earn')
  const colOT    = findCol(headers, 'Overtime', 'Overtime Earn', 'OT')
  const colPTO   = findCol(headers, 'Paid Time Off', 'PTO', 'Vacation')
  const colExp   = findCol(headers, 'Expenses', 'Expense', 'Reimbursements')
  const colNEC   = findCol(headers, '1099-NEC', '1099 NEC', 'NEC', '1099')
  const colSick  = findCol(headers, 'Sick', 'Sick Pay', 'Sick Leave')
  const colHol   = findCol(headers, 'Holiday', 'Holiday Pay')
  return rows
    .map(r => ({
      employeeId:     str(colId    ? r[colId]    : ''),
      name:           str(colName  ? r[colName]  : ''),
      orgLevel1:      str(colOrg1  ? r[colOrg1]  : ''),
      salaryEarnings: num(colSal   ? r[colSal]   : 0),
      bonus:          num(colBonus ? r[colBonus] : 0),
      employerTaxes:  num(colTax   ? r[colTax]   : 0),
      commission:     num(colComm  ? r[colComm]  : 0),
      hourlyEarnings: num(colHrly  ? r[colHrly]  : 0),
      overtime:       num(colOT    ? r[colOT]    : 0),
      pto:            num(colPTO   ? r[colPTO]   : 0),
      expenses:       num(colExp   ? r[colExp]   : 0),
      nec1099:        num(colNEC   ? r[colNEC]   : 0),
      sick:           num(colSick  ? r[colSick]  : 0),
      holiday:        num(colHol   ? r[colHol]   : 0),
    }))
    .filter(r => r.name || r.employeeId)
}

export function transformEarningsRows(rows: Record<string, unknown>[]): EarningsRecord[] {
  if (!rows.length) return []
  const headers = Object.keys(rows[0])
  const colId      = findCol(headers, 'Employee ID', 'Emp ID', 'EmployeeID', 'ID')
  const colName    = findCol(headers, 'Employee Name', 'Full Name', 'Name')
  const colPayItem = findCol(headers, 'Pay Item Name', 'Pay Item', 'Earning Code', 'Earnings Code', 'Pay Code')
  const colHours   = findCol(headers, 'Earnings Hours', 'Hours', 'Earn Hours')
  const colAmount  = findCol(headers, 'Earnings Amount', 'Amount', 'Earn Amount', 'Earnings')
  const colDate    = findCol(headers, 'Check Date', 'Pay Date', 'Payment Date', 'Date')
  const colCheck   = findCol(headers, 'Check Number', 'Check #', 'Check No', 'Check Num', 'CheckNumber')
  return rows
    .map(r => ({
      employeeId:     str(colId      ? r[colId]      : ''),
      name:           str(colName    ? r[colName]    : ''),
      payItemName:    str(colPayItem ? r[colPayItem] : ''),
      earningsHours:  num(colHours   ? r[colHours]   : 0),
      earningsAmount: num(colAmount  ? r[colAmount]  : 0),
      checkDate:      toISODate(colDate ? r[colDate] : ''),
      checkNumber:    str(colCheck   ? r[colCheck]   : ''),
    }))
    .filter(r => r.name || r.employeeId)
}

export function transformTurnoverRows(rows: Record<string, unknown>[]): TurnoverRecord[] {
  if (!rows.length) return []
  const headers = Object.keys(rows[0])
  const colId     = findCol(headers, 'Employee ID', 'Emp ID', 'EmployeeID', 'ID')
  const colName   = findCol(headers, 'Employee Name', 'Full Name', 'Name')
  const colStatus = findCol(headers, 'Status', 'Employment Status', 'Action')
  const colReason = findCol(headers, 'Status Reason', 'Action Reason', 'Termination Reason', 'Reason')
  const colDate   = findCol(headers, 'Change Date', 'Effective Date', 'Action Date', 'Date')
  const colPos    = findCol(headers, 'Position', 'Job Title', 'Title')
  const colOrg1   = findCol(headers, 'Organization (level 1)', 'Organization (Level 1)', 'Org level 1', 'Org Level 1', 'Department')
  const colSup    = findCol(headers, 'Supervisor', 'Manager', 'Reports To')
  return rows
    .map(r => ({
      employeeId:   str(colId     ? r[colId]     : ''),
      name:         str(colName   ? r[colName]   : ''),
      status:       str(colStatus ? r[colStatus] : ''),
      statusReason: str(colReason ? r[colReason] : ''),
      changeDate:   toISODate(colDate ? r[colDate] : ''),
      position:     str(colPos    ? r[colPos]    : ''),
      orgLevel1:    str(colOrg1   ? r[colOrg1]   : ''),
      supervisor:   str(colSup    ? r[colSup]    : ''),
    }))
    .filter(r => r.name || r.employeeId)
}
