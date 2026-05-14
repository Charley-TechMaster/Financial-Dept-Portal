import { useState, useEffect, useCallback } from 'react'

const THEME_EVENT = 'bfg-theme-change'

function getIsDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark'
}

export function useTheme() {
  const [isDark, setIsDark] = useState<boolean>(getIsDark)

  useEffect(() => {
    const handler = () => setIsDark(getIsDark())
    window.addEventListener(THEME_EVENT, handler)
    return () => window.removeEventListener(THEME_EVENT, handler)
  }, [])

  const toggleTheme = useCallback(() => {
    const next = isDark ? 'light' : 'dark'
    document.documentElement.setAttribute('data-theme', next)
    localStorage.setItem('bfg_theme', next)
    window.dispatchEvent(new Event(THEME_EVENT))
    const iframe = document.querySelector('iframe[src*="processing-2026-dashboard"]') as HTMLIFrameElement | null
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage({ theme: next }, '*')
    }
  }, [isDark])

  return { isDark, toggleTheme }
}
