import { useEffect, useState, useRef } from 'react'
import { getDashboardStats } from '../api'

const CHIPS = [
  { key: 'total_assets',      label: 'Total Assets',     icon: '◈', color: '#00D4AA', border: '#00D4AA' },
  { key: 'compliance_pct',    label: '% Compliant',      icon: '✓', color: '#10B981', border: '#10B981', suffix: '%' },
  { key: 'avg_rl_value',      label: 'Avg RL (mcd)',     icon: '◉', color: '#3B82F6', border: '#3B82F6' },
  { key: 'fail_count',        label: 'Failures',         icon: '⚠', color: '#EF4444', border: '#EF4444' },
  { key: 'predictive_alerts', label: 'Pred. Alerts',     icon: '◎', color: '#F59E0B', border: '#F59E0B' },
  { key: 'active_jobs',       label: 'Active Jobs',      icon: '⟳', color: '#8B5CF6', border: '#8B5CF6' },
]

const TOOLTIPS = {
  total_assets:      'Total road assets detected across all survey jobs',
  compliance_pct:    'Percentage of assets meeting IRC:67/IRC:35 minimum RL thresholds',
  avg_rl_value:      'Average retroreflectivity value in mcd/lx/m² across all assets',
  fail_count:        'Assets below 80% of IRC minimum — immediate maintenance required',
  predictive_alerts: 'Assets projected to fail within 90 days based on degradation trend',
  active_jobs:       'Survey jobs currently processing in the AI pipeline',
}

function useCountUp(target, duration = 1500) {
  const [value, setValue] = useState(0)
  const rafRef = useRef(null)
  useEffect(() => {
    if (target === null || target === undefined) return
    const start = performance.now()
    const animate = (now) => {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(eased * target))
      if (progress < 1) rafRef.current = requestAnimationFrame(animate)
    }
    rafRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafRef.current)
  }, [target, duration])
  return value
}

function StatChip({ chip, rawValue }) {
  const animated = useCountUp(rawValue)
  const display = rawValue !== undefined
    ? (chip.suffix ? `${animated}${chip.suffix}` : animated.toLocaleString())
    : null

  return (
    <div className="tooltip-wrap" style={{ position: 'relative' }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '8px 14px',
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderLeft: `3px solid ${chip.color}`,
        borderRadius: 8,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05)',
        minWidth: 130,
        cursor: 'default',
      }}>
        <span style={{ color: chip.color, fontSize: 14, lineHeight: 1 }}>{chip.icon}</span>
        <div>
          {display !== null ? (
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 15, fontWeight: 700, color: chip.color, lineHeight: 1.1 }}>
              {display}
            </div>
          ) : (
            <div className="skeleton" style={{ width: 60, height: 16 }} />
          )}
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2, fontWeight: 500, letterSpacing: '0.04em' }}>
            {chip.label}
          </div>
        </div>
      </div>
      <div className="tooltip">{TOOLTIPS[chip.key]}</div>
    </div>
  )
}

export default function StatsBar() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    getDashboardStats().then(r => setStats(r.data.data))
  }, [])

  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', gap: 8, padding: '10px 20px',
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
    }}>
      {CHIPS.map(chip => (
        <StatChip key={chip.key} chip={chip} rawValue={stats?.[chip.key]} />
      ))}
    </div>
  )
}
