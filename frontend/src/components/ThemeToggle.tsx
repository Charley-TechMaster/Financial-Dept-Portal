interface Props {
  isDark: boolean
  onToggle: () => void
}

export default function ThemeToggle({ isDark, onToggle }: Props) {
  return (
    <button
      onClick={onToggle}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={{
        width: 34,
        height: 34,
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--nav-btn-border)',
        background: 'var(--nav-btn-bg)',
        color: 'var(--nav-subtext)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 15,
        cursor: 'pointer',
        flexShrink: 0,
        transition: 'background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
      }}
      onMouseEnter={e => {
        const el = e.currentTarget
        el.style.borderColor = 'rgba(255,255,255,0.4)'
        el.style.color = 'var(--nav-text)'
        el.style.boxShadow = '0 0 10px rgba(180,210,255,0.15)'
      }}
      onMouseLeave={e => {
        const el = e.currentTarget
        el.style.borderColor = 'var(--nav-btn-border)'
        el.style.color = 'var(--nav-subtext)'
        el.style.boxShadow = 'none'
      }}
    >
      {isDark ? '☀' : '🌙'}
    </button>
  )
}
