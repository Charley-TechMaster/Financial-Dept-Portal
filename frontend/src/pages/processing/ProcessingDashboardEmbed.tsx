import { useRef } from 'react'

export default function ProcessingDashboardEmbed() {
  const ref = useRef<HTMLIFrameElement>(null)

  function handleLoad() {
    const iframe = ref.current
    if (!iframe?.contentWindow) return
    const theme = document.documentElement.getAttribute('data-theme') ?? 'dark'
    iframe.contentWindow.postMessage({ theme }, '*')
  }

  return (
    <iframe
      ref={ref}
      src="/processing-2026-dashboard.html"
      onLoad={handleLoad}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        border: 'none',
        margin: 0,
        padding: 0,
        zIndex: 99999,
        display: 'block',
        backgroundColor: '#0c0e13'
      }}
      title="Processing Dashboard"
    />
  )
}
