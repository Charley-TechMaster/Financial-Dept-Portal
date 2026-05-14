import { useState, useEffect, useCallback } from 'react'
import { DEPARTMENTS, AUDIT_LOGS, FILE_RECORDS } from '../data/mockData'
import type { Department, AuditLog, FileRecord } from '../types'

const API_URL = import.meta.env.VITE_API_URL || ''

// Falls back to mock data when no API_URL is configured (local dev)
function isMockMode() {
  return !API_URL || API_URL === 'http://localhost:3001'
}

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) throw new Error(`API error ${res.status}: ${res.statusText}`)
  return res.json()
}

export function useDepartments() {
  const [data, setData] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isMockMode()) {
      setTimeout(() => { setData(DEPARTMENTS); setLoading(false) }, 300)
      return
    }
    apiFetch<Department[]>('/departments')
      .then(d => { setData(d); setLoading(false) })
      .catch(e => { setError(String(e)); setLoading(false) })
  }, [])

  return { data, loading, error }
}

export function useAuditLogs() {
  const [data, setData] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(() => {
    setLoading(true)
    if (isMockMode()) {
      setTimeout(() => { setData([...AUDIT_LOGS]); setLoading(false) }, 350)
      return
    }
    apiFetch<AuditLog[]>('/audit/logs')
      .then(d => { setData(d); setLoading(false) })
      .catch(e => { setError(String(e)); setLoading(false) })
  }, [])

  useEffect(() => { refetch() }, [refetch])

  return { data, loading, error, refetch }
}

export function useFiles() {
  const [data, setData] = useState<FileRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(() => {
    setLoading(true)
    if (isMockMode()) {
      setTimeout(() => { setData([...FILE_RECORDS]); setLoading(false) }, 300)
      return
    }
    apiFetch<FileRecord[]>('/files')
      .then(d => { setData(d); setLoading(false) })
      .catch(e => { setError(String(e)); setLoading(false) })
  }, [])

  useEffect(() => { refetch() }, [refetch])

  return { data, loading, error, refetch }
}
