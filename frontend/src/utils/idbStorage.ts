const DB_NAME = 'bfg_portal'
const DB_VERSION = 1

export const IDB_STORES = {
  employees: 'bfg_employee_listing',
  labor:     'bfg_labor_distribution',
  earnings:  'bfg_earnings',
  turnover:  'bfg_hiring_turnover',
} as const

export type IdbStoreName = typeof IDB_STORES[keyof typeof IDB_STORES]

let _dbPromise: Promise<IDBDatabase> | null = null

function getDB(): Promise<IDBDatabase> {
  if (_dbPromise) return _dbPromise
  _dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result
      for (const name of Object.values(IDB_STORES)) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: '__key' })
        }
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return _dbPromise
}

type StoredRow = Record<string, unknown>
type StoredEntry = { __key: string; rows: StoredRow[] }

// Dedup fingerprint: Employee ID + Check date + Earning name when present,
// otherwise a sorted JSON hash of the row (strips internal fields first).
function rowFingerprint(row: StoredRow): string {
  const empId    = String(row['Employee ID']  ?? '').trim()
  const checkDate = String(row['Check date']  ?? row['Check Date']  ?? '').trim()
  const earnName  = String(row['Earning name'] ?? row['Earning Name'] ?? '').trim()
  if (checkDate || earnName) return `${empId}|${checkDate}|${earnName}`
  const clean: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) {
    if (k !== '_fileId' && k !== '__key') clean[k] = v
  }
  return JSON.stringify(Object.fromEntries(Object.entries(clean).sort()))
}

async function readStore(store: IdbStoreName): Promise<StoredRow[]> {
  const db = await getDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly')
    const req = tx.objectStore(store).get('rows')
    req.onsuccess = () => resolve(((req.result as StoredEntry | undefined)?.rows) ?? [])
    req.onerror = () => reject(req.error)
  })
}

async function writeStore(store: IdbStoreName, rows: StoredRow[]): Promise<void> {
  const db = await getDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite')
    const entry: StoredEntry = { __key: 'rows', rows }
    const req = tx.objectStore(store).put(entry)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

function stripInternal(row: StoredRow): Record<string, unknown> {
  const clean: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) {
    if (k !== '_fileId' && k !== '__key') clean[k] = v
  }
  return clean
}

/** Returns all stored rows for a category without internal tracking fields. */
export async function idbGetAll(store: IdbStoreName): Promise<Record<string, unknown>[]> {
  const rows = await readStore(store)
  return rows.map(stripInternal)
}

/** Merges new rows into a store, deduplicating by fingerprint. */
export async function idbMerge(
  store: IdbStoreName,
  fileId: string,
  newRows: Record<string, unknown>[],
): Promise<{ added: number; dupes: number }> {
  const existing = await readStore(store)
  const seen = new Set(existing.map(rowFingerprint))
  const toAdd: StoredRow[] = []
  let dupes = 0
  for (const row of newRows) {
    const fp = rowFingerprint(row)
    if (seen.has(fp)) { dupes++; continue }
    seen.add(fp)
    toAdd.push({ ...row, _fileId: fileId })
  }
  await writeStore(store, [...existing, ...toAdd])
  return { added: toAdd.length, dupes }
}

/** Removes all rows belonging to a specific file. */
export async function idbRemoveFile(store: IdbStoreName, fileId: string): Promise<void> {
  const existing = await readStore(store)
  await writeStore(store, existing.filter(r => r['_fileId'] !== fileId))
}

/** Removes all rows from a store. */
export async function idbClearStore(store: IdbStoreName): Promise<void> {
  await writeStore(store, [])
}

/** Clears all stores. */
export async function idbClearAll(): Promise<void> {
  await Promise.all(Object.values(IDB_STORES).map(s => idbClearStore(s as IdbStoreName)))
}

/**
 * Detects the earliest and latest date in a set of raw rows by scanning
 * common date column names. Returns undefined if no parseable dates found.
 */
export function detectDateRange(rows: Record<string, unknown>[]): { from: string; to: string } | undefined {
  const timestamps: number[] = []
  for (const r of rows) {
    const v = r['Check date'] ?? r['Check Date'] ?? r['Change date'] ??
              r['Change Date'] ?? r['Effective Date'] ?? r['Pay Date']
    if (!v) continue
    const d = new Date(String(v))
    if (!isNaN(d.getTime())) timestamps.push(d.getTime())
  }
  if (!timestamps.length) return undefined
  timestamps.sort((a, b) => a - b)
  return {
    from: new Date(timestamps[0]).toISOString().split('T')[0],
    to:   new Date(timestamps[timestamps.length - 1]).toISOString().split('T')[0],
  }
}
