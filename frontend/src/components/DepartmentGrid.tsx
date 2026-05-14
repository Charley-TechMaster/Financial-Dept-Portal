import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '../hooks/useTheme'
import {
  IconBuilding, IconChartBar, IconScale, IconBuildingSkyscraper,
  IconLink, IconFileText, IconUsers, IconSpeakerphone,
  IconCash, IconSettings, IconTarget, IconTrendingUp, IconHome,
} from '@tabler/icons-react'
import type { Department } from '../types'

interface Props {
  departments: Department[]
  loading?: boolean
}

type TablerIcon = React.ComponentType<{ size?: number | string; stroke?: number | string; color?: string }>

const DEPT_ICON: Record<string, TablerIcon> = {
  ADMIN: IconBuilding,
  BI:    IconChartBar,
  COMP:  IconScale,
  CORP:  IconBuildingSkyscraper,
  CORR:  IconLink,
  LOA:   IconFileText,
  HR:    IconUsers,
  MKT:   IconSpeakerphone,
  PAY:   IconCash,
  PROC:  IconSettings,
  REC:   IconTarget,
  SALES: IconTrendingUp,
  BRE:   IconHome,
}

const DEPT_COLOR_LIGHT: Record<string, string> = {
  ADMIN: '#8fafd4', BI:   '#fb923c', COMP:  '#4ade80', CORP:  '#38bdf8',
  CORR:  '#c084fc', LOA:  '#34d399', HR:    '#8fafd4', MKT:   '#fb923c',
  PAY:   '#4ade80', PROC: '#38bdf8', REC:   '#c084fc', SALES: '#34d399',
  BRE:   '#fb923c',
}

const DEPT_COLOR_DARK: Record<string, string> = {
  ADMIN: '#2e90fa', BI:   '#BB86FC', COMP:  '#EF9F27', CORP:  '#0e61ba',
  CORR:  '#dfe3eb', LOA:  '#EF9F27', HR:    '#BB86FC', MKT:   '#E24B4A',
  PAY:   '#2e90fa', PROC: '#0e61ba', REC:   '#BB86FC', SALES: '#EF9F27',
  BRE:   '#E24B4A',
}

export default function DepartmentGrid({ departments, loading }: Props) {
  const [hovered, setHovered] = useState<number | null>(null)
  const navigate = useNavigate()
  const { isDark } = useTheme()
  const DEPT_COLOR = isDark ? DEPT_COLOR_DARK : DEPT_COLOR_LIGHT

  function handleClick(dept: Department) {
    if (dept.code === 'PROC') {
      navigate('/processing-dashboard')
    } else {
      navigate(`/department/${dept.id}`)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
        {Array.from({ length: 13 }).map((_, i) => (
          <div key={i} style={{
            background: '#0e1f44', borderRadius: 0, padding: 20, height: 110,
            animation: 'pulse 1.5s ease-in-out infinite',
          }} />
        ))}
      </div>
    )
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
      {departments.map(dept => {
        const color = DEPT_COLOR[dept.code] ?? '#8fafd4'
        const Icon = DEPT_ICON[dept.code] ?? IconBuilding
        const isHovered = hovered === dept.id

        return (
          <div
            key={dept.id}
            onMouseEnter={() => setHovered(dept.id)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => handleClick(dept)}
            style={{
              background: isHovered ? '#152e63' : '#0e1f44',
              border: '0.5px solid #152e63',
              borderRadius: 0,
              padding: '16px 14px',
              cursor: 'pointer',
              transition: 'background 0.15s ease',
            }}
          >
            <div style={{
              width: 36, height: 36, borderRadius: 0,
              background: 'rgba(255,255,255,0.08)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: 12,
            }}>
              <Icon size={20} stroke={1.5} color={color} />
            </div>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#ffffff', marginBottom: 4, lineHeight: 1.3 }}>
              {dept.name}
            </div>
            <div style={{ fontSize: 10, color: '#8fafd4' }}>
              View dashboard →
            </div>
          </div>
        )
      })}
    </div>
  )
}

