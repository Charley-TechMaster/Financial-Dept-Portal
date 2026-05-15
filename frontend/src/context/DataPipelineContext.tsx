import { createContext, useContext, useState, useCallback, useMemo, useEffect, type ReactNode } from 'react'
import type { EmployeeRecord, LaborRecord, EarningsRecord, TurnoverRecord } from '../types/pipeline'
import { parseFirstSheet } from '../utils/excelParsers'
import {
  transformEmployeeRows,
  transformLaborRows,
  transformEarningsRows,
  transformTurnoverRows,
} from '../utils/excelParsers'
import {
  IDB_STORES,
  idbGetAll,
  idbMerge,
  idbRemoveFile,
  idbClearStore,
  idbClearAll,
  detectDateRange,
  type IdbStoreName,
} from '../utils/idbStorage'

function genId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

// Strip leading numeric org codes so "100 Administration" / "100-Administration" / "100 – Administration"
// all match "Administration". Handles spaces, hyphens, en-dash, em-dash, underscores after digits.
export function normOrgMatch(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/^\d+[\s \-–—_]+/, '')
    .trim()
}

// ── Metadata storage (lightweight, in localStorage) ───────────────────────────
// Actual data lives in IndexedDB; only file-level metadata is kept in localStorage.

const LS_META = {
  employees: 'bfg_employee_files',
  labor:     'bfg_labor_files',
  earnings:  'bfg_earnings_files',
  turnover:  'bfg_turnover_files',
} as const

// On first load after the IDB migration, clear all legacy keys so the user
// starts fresh and is prompted to re-upload all files.
const SCHEMA_VER_KEY = 'bfg_schema_version'
const SCHEMA_VER     = '2'

function migrateIfNeeded() {
  if (localStorage.getItem(SCHEMA_VER_KEY) === SCHEMA_VER) return
  const LEGACY_KEYS = [
    'bfg_employee_listing', 'bfg_labor_raw',
    'bfg_labor_distribution', 'bfg_earnings', 'bfg_hiring_turnover',
    'bfg_employee_files', 'bfg_labor_files', 'bfg_earnings_files', 'bfg_turnover_files',
  ]
  LEGACY_KEYS.forEach(k => localStorage.removeItem(k))
  idbClearAll().catch(console.error)
  localStorage.setItem(SCHEMA_VER_KEY, SCHEMA_VER)
  console.log('[Pipeline] Migrated to schema v2 — please re-upload all four Excel files.')
}

export interface FileMeta {
  id: string
  fileName: string
  uploadedAt: string
  recordCount: number
  dateRange?: { from: string; to: string }
}

function loadMeta(key: string): FileMeta[] {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as FileMeta[]) : []
  } catch {
    return []
  }
}

function saveMeta(key: string, meta: FileMeta[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(meta))
  } catch (e) {
    console.warn('[Pipeline] localStorage write failed:', e)
  }
}

interface DataPipelineContextValue {
  // File metadata per category
  employeeFiles:  FileMeta[]
  laborFiles:     FileMeta[]
  earningsFiles:  FileMeta[]
  turnoverFiles:  FileMeta[]

  // Raw rows from IDB (original Excel column names)
  employeeRaw: Record<string, unknown>[]
  laborRaw:    Record<string, unknown>[]
  earningsRaw: Record<string, unknown>[]
  turnoverRaw: Record<string, unknown>[]

  // Typed records derived from raw rows
  employees: EmployeeRecord[]
  labor:     LaborRecord[]
  earnings:  EarningsRecord[]
  turnover:  TurnoverRecord[]

  // True while initial IDB load is in progress
  dataLoading: boolean

  uploading: { employees: boolean; labor: boolean; earnings: boolean; turnover: boolean }
  errors:    { employees: string | null; labor: string | null; earnings: string | null; turnover: string | null }

  hasData: boolean

  addEmployeeListing:   (file: File) => Promise<void>
  addLaborDistribution: (file: File) => Promise<void>
  addEarningsBlended:   (file: File) => Promise<void>
  addHiringTurnover:    (file: File) => Promise<void>

  removeEmployeeFile:  (id: string) => Promise<void>
  removeLaborFile:     (id: string) => Promise<void>
  removeEarningsFile:  (id: string) => Promise<void>
  removeTurnoverFile:  (id: string) => Promise<void>

  clearEmployeeFiles:  () => Promise<void>
  clearLaborFiles:     () => Promise<void>
  clearEarningsFiles:  () => Promise<void>
  clearTurnoverFiles:  () => Promise<void>

  clearAllData: () => Promise<void>

  getDeptEmployees: (deptName: string) => EmployeeRecord[]
  getDeptLabor:     (deptName: string) => LaborRecord[]
  getDeptEarnings:  (deptName: string) => EarningsRecord[]
  getDeptTurnover:  (deptName: string) => TurnoverRecord[]
}

const DataPipelineContext = createContext<DataPipelineContextValue | null>(null)

export function DataPipelineProvider({ children }: { children: ReactNode }) {
  // Run schema migration once before any state initialises
  migrateIfNeeded()

  // ── metadata (localStorage) ────────────────────────────────────────────────
  const [employeeFiles, setEmployeeFiles] = useState<FileMeta[]>(() => loadMeta(LS_META.employees))
  const [laborFiles,    setLaborFiles]    = useState<FileMeta[]>(() => loadMeta(LS_META.labor))
  const [earningsFiles, setEarningsFiles] = useState<FileMeta[]>(() => loadMeta(LS_META.earnings))
  const [turnoverFiles, setTurnoverFiles] = useState<FileMeta[]>(() => loadMeta(LS_META.turnover))

  // ── raw rows from IDB ──────────────────────────────────────────────────────
  const [employeeRaw, setEmployeeRaw] = useState<Record<string, unknown>[]>([])
  const [laborRaw,    setLaborRaw]    = useState<Record<string, unknown>[]>([])
  const [earningsRaw, setEarningsRaw] = useState<Record<string, unknown>[]>([])
  const [turnoverRaw, setTurnoverRaw] = useState<Record<string, unknown>[]>([])

  const [dataLoading, setDataLoading] = useState(true)

  const [uploading, setUploading] = useState({ employees: false, labor: false, earnings: false, turnover: false })
  const [errors,    setErrors]    = useState<{ employees: string | null; labor: string | null; earnings: string | null; turnover: string | null }>(
    { employees: null, labor: null, earnings: null, turnover: null }
  )

  // Load all four categories from IDB on mount.
  // Employee Listing gets a duplicate-ID check — if any Employee ID appears more than once
  // (from a prior append-mode upload), clear the store and set a flag so FilesTab shows a warning.
  useEffect(() => {
    Promise.all([
      idbGetAll(IDB_STORES.employees).then(async rows => {
        const seen = new Set<string>()
        const hasDupes = rows.some(r => {
          const id = String(r['Employee ID'] ?? '').trim()
          if (!id) return false
          if (seen.has(id)) return true
          seen.add(id)
          return false
        })
        if (hasDupes) {
          console.warn('[Pipeline] Duplicate Employee IDs detected — clearing store, re-upload required')
          await idbClearStore(IDB_STORES.employees as IdbStoreName)
          saveMeta(LS_META.employees, [])
          setEmployeeFiles([])
          localStorage.setItem('bfg_employee_reset', 'true')
          return []
        }
        return rows
      }).then(setEmployeeRaw),
      idbGetAll(IDB_STORES.labor).then(setLaborRaw),
      idbGetAll(IDB_STORES.earnings).then(setEarningsRaw),
      idbGetAll(IDB_STORES.turnover).then(setTurnoverRaw),
    ])
      .catch(e => console.error('[Pipeline] IDB load error:', e))
      .finally(() => setDataLoading(false))
  }, [])

  // ── typed records (derived from raw rows) ──────────────────────────────────
  const employees = useMemo(() => transformEmployeeRows(employeeRaw), [employeeRaw])
  const labor     = useMemo(() => transformLaborRows(laborRaw),       [laborRaw])
  const earnings  = useMemo(() => transformEarningsRows(earningsRaw), [earningsRaw])
  const turnover  = useMemo(() => transformTurnoverRows(turnoverRaw), [turnoverRaw])

  // ── upload handlers ────────────────────────────────────────────────────────

  const addEmployeeListing = useCallback(async (file: File) => {
    setUploading(u => ({ ...u, employees: true }))
    setErrors(e => ({ ...e, employees: null }))
    try {
      const rows = await parseFirstSheet(file)
      console.log(`[Pipeline] Employee Listing: ${rows.length} rows from "${file.name}"`)
      if (rows.length > 0) {
        console.log('[Pipeline] Employee Listing headers:', Object.keys(rows[0]))
        console.log('[Pipeline] Employee Listing first row:', JSON.stringify(rows[0]))
      }
      // Employee Listing is a current snapshot — always replace, never accumulate
      await idbClearStore(IDB_STORES.employees as IdbStoreName)
      saveMeta(LS_META.employees, [])
      setEmployeeFiles([])
      localStorage.removeItem('bfg_employee_reset')
      const fileId = genId()
      const { added, dupes } = await idbMerge(IDB_STORES.employees, fileId, rows)
      console.log(`[Pipeline] Employee Listing saved: ${added} rows, ${dupes} dupes in file`)
      const allRows = await idbGetAll(IDB_STORES.employees)
      setEmployeeRaw(allRows)
      const meta: FileMeta = {
        id: fileId, fileName: file.name, uploadedAt: new Date().toISOString(),
        recordCount: added, dateRange: detectDateRange(rows),
      }
      setEmployeeFiles([meta]); saveMeta(LS_META.employees, [meta])
    } catch (e) {
      console.error('[Pipeline] Employee Listing error:', e)
      setErrors(er => ({ ...er, employees: String(e) }))
    } finally {
      setUploading(u => ({ ...u, employees: false }))
    }
  }, [])

  const addLaborDistribution = useCallback(async (file: File) => {
    setUploading(u => ({ ...u, labor: true }))
    setErrors(e => ({ ...e, labor: null }))
    try {
      const rows = await parseFirstSheet(file)
      console.log(`[Pipeline] Labor Distribution: ${rows.length} rows from "${file.name}"`)
      if (rows.length > 0) {
        console.log('[Pipeline] Labor Distribution headers:', Object.keys(rows[0]))
        console.log('[Pipeline] Labor Distribution first row:', JSON.stringify(rows[0]))
        console.log('[Pipeline] Labor Distribution Employee ID sample:', String(rows[0]['Employee ID'] ?? '(missing)'))
      }
      const fileId = genId()
      const { added, dupes } = await idbMerge(IDB_STORES.labor, fileId, rows)
      console.log(`[Pipeline] Labor Distribution merged: ${added} added, ${dupes} dupes skipped`)
      const allRows = await idbGetAll(IDB_STORES.labor)
      setLaborRaw(allRows)
      const meta: FileMeta = {
        id: fileId, fileName: file.name, uploadedAt: new Date().toISOString(),
        recordCount: added, dateRange: detectDateRange(rows),
      }
      setLaborFiles(prev => { const next = [...prev, meta]; saveMeta(LS_META.labor, next); return next })
    } catch (e) {
      console.error('[Pipeline] Labor Distribution error:', e)
      setErrors(er => ({ ...er, labor: String(e) }))
    } finally {
      setUploading(u => ({ ...u, labor: false }))
    }
  }, [])

  const addEarningsBlended = useCallback(async (file: File) => {
    setUploading(u => ({ ...u, earnings: true }))
    setErrors(e => ({ ...e, earnings: null }))
    try {
      const rows = await parseFirstSheet(file)
      console.log(`[Pipeline] Earnings Blended: ${rows.length} rows from "${file.name}"`)
      const fileId = genId()
      const { added, dupes } = await idbMerge(IDB_STORES.earnings, fileId, rows)
      console.log(`[Pipeline] Earnings Blended merged: ${added} added, ${dupes} dupes skipped`)
      const allRows = await idbGetAll(IDB_STORES.earnings)
      setEarningsRaw(allRows)
      const meta: FileMeta = {
        id: fileId, fileName: file.name, uploadedAt: new Date().toISOString(),
        recordCount: added, dateRange: detectDateRange(rows),
      }
      setEarningsFiles(prev => { const next = [...prev, meta]; saveMeta(LS_META.earnings, next); return next })
    } catch (e) {
      console.error('[Pipeline] Earnings Blended error:', e)
      setErrors(er => ({ ...er, earnings: String(e) }))
    } finally {
      setUploading(u => ({ ...u, earnings: false }))
    }
  }, [])

  const addHiringTurnover = useCallback(async (file: File) => {
    setUploading(u => ({ ...u, turnover: true }))
    setErrors(e => ({ ...e, turnover: null }))
    try {
      const rows = await parseFirstSheet(file)
      console.log(`[Pipeline] Hiring & Turnover: ${rows.length} rows from "${file.name}"`)
      const fileId = genId()
      const { added, dupes } = await idbMerge(IDB_STORES.turnover, fileId, rows)
      console.log(`[Pipeline] Hiring & Turnover merged: ${added} added, ${dupes} dupes skipped`)
      const allRows = await idbGetAll(IDB_STORES.turnover)
      setTurnoverRaw(allRows)
      const meta: FileMeta = {
        id: fileId, fileName: file.name, uploadedAt: new Date().toISOString(),
        recordCount: added, dateRange: detectDateRange(rows),
      }
      setTurnoverFiles(prev => { const next = [...prev, meta]; saveMeta(LS_META.turnover, next); return next })
    } catch (e) {
      console.error('[Pipeline] Hiring & Turnover error:', e)
      setErrors(er => ({ ...er, turnover: String(e) }))
    } finally {
      setUploading(u => ({ ...u, turnover: false }))
    }
  }, [])

  // ── remove single file ─────────────────────────────────────────────────────

  const removeEmployeeFile = useCallback(async (id: string) => {
    await idbRemoveFile(IDB_STORES.employees, id)
    setEmployeeRaw(await idbGetAll(IDB_STORES.employees))
    setEmployeeFiles(prev => { const next = prev.filter(f => f.id !== id); saveMeta(LS_META.employees, next); return next })
  }, [])

  const removeLaborFile = useCallback(async (id: string) => {
    await idbRemoveFile(IDB_STORES.labor, id)
    setLaborRaw(await idbGetAll(IDB_STORES.labor))
    setLaborFiles(prev => { const next = prev.filter(f => f.id !== id); saveMeta(LS_META.labor, next); return next })
  }, [])

  const removeEarningsFile = useCallback(async (id: string) => {
    await idbRemoveFile(IDB_STORES.earnings, id)
    setEarningsRaw(await idbGetAll(IDB_STORES.earnings))
    setEarningsFiles(prev => { const next = prev.filter(f => f.id !== id); saveMeta(LS_META.earnings, next); return next })
  }, [])

  const removeTurnoverFile = useCallback(async (id: string) => {
    await idbRemoveFile(IDB_STORES.turnover, id)
    setTurnoverRaw(await idbGetAll(IDB_STORES.turnover))
    setTurnoverFiles(prev => { const next = prev.filter(f => f.id !== id); saveMeta(LS_META.turnover, next); return next })
  }, [])

  // ── clear entire category ──────────────────────────────────────────────────

  const clearEmployeeFiles = useCallback(async () => {
    await idbClearStore(IDB_STORES.employees as IdbStoreName)
    setEmployeeRaw([])
    setEmployeeFiles([]); saveMeta(LS_META.employees, [])
  }, [])

  const clearLaborFiles = useCallback(async () => {
    await idbClearStore(IDB_STORES.labor as IdbStoreName)
    setLaborRaw([])
    setLaborFiles([]); saveMeta(LS_META.labor, [])
  }, [])

  const clearEarningsFiles = useCallback(async () => {
    await idbClearStore(IDB_STORES.earnings as IdbStoreName)
    setEarningsRaw([])
    setEarningsFiles([]); saveMeta(LS_META.earnings, [])
  }, [])

  const clearTurnoverFiles = useCallback(async () => {
    await idbClearStore(IDB_STORES.turnover as IdbStoreName)
    setTurnoverRaw([])
    setTurnoverFiles([]); saveMeta(LS_META.turnover, [])
  }, [])

  const clearAllData = useCallback(async () => {
    await idbClearAll()
    setEmployeeRaw([]); setLaborRaw([]); setEarningsRaw([]); setTurnoverRaw([])
    setEmployeeFiles([]); setLaborFiles([]); setEarningsFiles([]); setTurnoverFiles([])
    Object.values(LS_META).forEach(k => localStorage.removeItem(k))
  }, [])

  // ── per-dept helpers ───────────────────────────────────────────────────────

  const getDeptEmployees = useCallback((deptName: string): EmployeeRecord[] => {
    const n = normOrgMatch(deptName)
    return employees.filter(e => normOrgMatch(e.orgLevel1) === n)
  }, [employees])

  const getDeptLabor = useCallback((deptName: string): LaborRecord[] => {
    const n = normOrgMatch(deptName)
    const hasOrgInfo = labor.some(l => l.orgLevel1 && l.orgLevel1.trim() !== '')
    if (hasOrgInfo) return labor.filter(l => normOrgMatch(l.orgLevel1) === n)
    const ids = new Set(employees.filter(e => normOrgMatch(e.orgLevel1) === n).map(e => e.employeeId).filter(Boolean))
    return ids.size > 0 ? labor.filter(l => ids.has(l.employeeId)) : []
  }, [employees, labor])

  const getDeptEarnings = useCallback((deptName: string): EarningsRecord[] => {
    const n = normOrgMatch(deptName)
    // Derive IDs from labor records (historical dept membership) — EarningsRecord has no orgLevel1.
    const hasOrgInfo = labor.some(l => l.orgLevel1 && l.orgLevel1.trim() !== '')
    const ids = hasOrgInfo
      ? new Set(labor.filter(l => normOrgMatch(l.orgLevel1) === n).map(l => l.employeeId).filter(Boolean))
      : new Set(employees.filter(e => normOrgMatch(e.orgLevel1) === n).map(e => e.employeeId).filter(Boolean))
    return ids.size > 0 ? earnings.filter(e => ids.has(e.employeeId)) : []
  }, [employees, labor, earnings])

  const getDeptTurnover = useCallback((deptName: string): TurnoverRecord[] => {
    const n = normOrgMatch(deptName)
    return turnover.filter(t => normOrgMatch(t.orgLevel1) === n)
  }, [turnover])

  const hasData = employeeFiles.length > 0 || laborFiles.length > 0 || earningsFiles.length > 0 || turnoverFiles.length > 0

  return (
    <DataPipelineContext.Provider value={{
      employeeFiles, laborFiles, earningsFiles, turnoverFiles,
      employeeRaw, laborRaw, earningsRaw, turnoverRaw,
      employees, labor, earnings, turnover,
      dataLoading, uploading, errors, hasData,
      addEmployeeListing, addLaborDistribution, addEarningsBlended, addHiringTurnover,
      removeEmployeeFile, removeLaborFile, removeEarningsFile, removeTurnoverFile,
      clearEmployeeFiles, clearLaborFiles, clearEarningsFiles, clearTurnoverFiles,
      clearAllData,
      getDeptEmployees, getDeptLabor, getDeptEarnings, getDeptTurnover,
    }}>
      {children}
    </DataPipelineContext.Provider>
  )
}

export function useDataPipeline() {
  const ctx = useContext(DataPipelineContext)
  if (!ctx) throw new Error('useDataPipeline must be used within DataPipelineProvider')
  return ctx
}
