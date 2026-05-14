import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import * as XLSX from 'xlsx'

export type PageKey =
  | 'overview' | 'employees' | 'expenseTypes' | 'statistics'
  | 'subscriptionCosts' | 'hires' | 'earnings' | 'units'
  | 'hours' | 'overtime' | 'specialProjects' | 'loanVolume'

export const PAGE_KEYS: PageKey[] = [
  'overview', 'employees', 'expenseTypes', 'statistics',
  'subscriptionCosts', 'hires', 'earnings', 'units',
  'hours', 'overtime', 'specialProjects', 'loanVolume',
]

export const PAGE_LABELS: Record<PageKey, string> = {
  overview:          'Overview',
  employees:         'Employees',
  expenseTypes:      'Expense Types',
  statistics:        'Statistics',
  subscriptionCosts: 'Subscription Costs',
  hires:             'Hires',
  earnings:          'Earnings',
  units:             'Units',
  hours:             'Hours',
  overtime:          'Overtime',
  specialProjects:   'Special Projects',
  loanVolume:        'Loan Volume',
}

export interface SheetData {
  name: string
  headers: string[]
  rows: Record<string, unknown>[]
}

interface ProcessingContextValue {
  workbookName: string | null
  sheets: SheetData[]
  mappings: Partial<Record<PageKey, string>>
  isLoaded: boolean
  uploadWorkbook: (file: File) => Promise<void>
  updateMapping: (page: PageKey, sheetName: string) => void
  clearMapping: (page: PageKey) => void
  getPageData: (page: PageKey) => SheetData | null
  clearWorkbook: () => void
}

const ProcessingContext = createContext<ProcessingContextValue | null>(null)

export function ProcessingProvider({ children }: { children: ReactNode }) {
  const [workbookName, setWorkbookName] = useState<string | null>(null)
  const [sheets, setSheets] = useState<SheetData[]>([])
  const [mappings, setMappings] = useState<Partial<Record<PageKey, string>>>({})

  const uploadWorkbook = useCallback(async (file: File) => {
    const buffer = await file.arrayBuffer()
    const wb = XLSX.read(buffer, { type: 'array', cellDates: true })

    const parsed: SheetData[] = wb.SheetNames.map(name => {
      const ws = wb.Sheets[name]
      const raw = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' })
      if (!raw.length) return { name, headers: [], rows: [] }
      const headers = (raw[0] as unknown[]).map(h => String(h ?? ''))
      const rows = (raw.slice(1) as unknown[][]).map(arr =>
        Object.fromEntries(headers.map((h, i) => [h, arr[i] ?? '']))
      )
      return { name, headers, rows }
    })

    setWorkbookName(file.name)
    setSheets(parsed)
    setMappings({})
  }, [])

  const updateMapping = useCallback((page: PageKey, sheetName: string) => {
    setMappings(m => ({ ...m, [page]: sheetName }))
  }, [])

  const clearMapping = useCallback((page: PageKey) => {
    setMappings(m => { const n = { ...m }; delete n[page]; return n })
  }, [])

  const getPageData = useCallback((page: PageKey): SheetData | null => {
    const name = mappings[page]
    if (!name) return null
    return sheets.find(s => s.name === name) ?? null
  }, [sheets, mappings])

  const clearWorkbook = useCallback(() => {
    setWorkbookName(null)
    setSheets([])
    setMappings({})
  }, [])

  return (
    <ProcessingContext.Provider value={{
      workbookName, sheets, mappings,
      isLoaded: workbookName !== null,
      uploadWorkbook, updateMapping, clearMapping,
      getPageData, clearWorkbook,
    }}>
      {children}
    </ProcessingContext.Provider>
  )
}

export function useProcessingData() {
  const ctx = useContext(ProcessingContext)
  if (!ctx) throw new Error('useProcessingData must be used within ProcessingProvider')
  return ctx
}
