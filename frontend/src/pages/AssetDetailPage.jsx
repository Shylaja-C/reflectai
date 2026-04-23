import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getAsset } from '../api'
import StatusBadge from '../components/StatusBadge'
import { SkeletonCard } from '../components/Skeleton'
import { fmt } from '../utils/fmt'
import RLChart from '../components/RLChart'

const ASSET_ICONS = { traffic_sign_gantry:'🚦', traffic_sign_shoulder:'⚠️', lane_line:'🛣️', arrow_marking:'➡️', zebra_crossing:'🦓', road_stud:'💎', delineator:'🔶' }

function CircleProgress({ pct, color, size = 80 }) {
  const r = (size - 8) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (Math.min(pct, 100) / 100) * circ
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1E2D45" strokeWidth={6} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={6}
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 1s ease-out' }} />
    </svg>
  )
}

export default function AssetDetailPage() {
  const { id } = useParams()
  const [asset, setAsset] = useState(null)

  useEffect(() => { getAsset(id).then(r => setAsset(r.data.data)) }, [id])

  if (!asset) return <div style={{ padding: 24 }}><SkeletonCard rows={10} /></div>

  const trendData = asset.trend.map(t => ({ date: fmt(t.date,'dd MMM yy'), rl: t.rl_value }))
  const pct = ((asset.rl_value / asset.rl_threshold) * 100).toFixed(1)
  const isFail = asset.compliance_status === 'FAIL'
  const isWarn = asset.compliance_status === 'WARNING'
  const color = isFail ? '#EF4444' : isWarn ? '#F59E0B' : '#10B981'

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }} className="fade-in">
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>
        <Link to="/" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Map</Link>
        <span>›</span>
        <Link to="/assets" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Assets</Link>
        <span>›</span>
        <span style={{ color: '#00D4AA', fontWeight: 600 }}>Asset #{asset.id}</span>
      </div>

      {/* Hero */}
      <div className="card" style={{ padding: 28, marginBottom: 20, borderLeft: `4px solid ${color}` }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 280 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <span style={{ fontSize: 28 }}>{ASSET_ICONS[asset.asset_type]||'📍'}</span>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 2 }}>Asset Type</div>
                <div style={{ fontWeight: 700, fontSize: 18, color: '#F1F5F9', textTransform: 'capitalize' }}>{asset.asset_type.replace(/_/g,' ')}</div>
              </div>
              <StatusBadge status={asset.compliance_status} />
              {asset.has_predictive_alert && (
                <span style={{ padding: '3px 10px', borderRadius: 99, fontSize: 11, fontWeight: 700, background: 'rgba(245,158,11,0.12)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.25)', animation: 'pulseTeal 2s infinite' }}>⚠ PREDICTIVE ALERT</span>
              )}
            </div>

            {/* Big RL number */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>Retroreflectivity Value</div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 64, fontWeight: 700, color, lineHeight: 1, letterSpacing: '-0.03em' }}>
                {asset.rl_value.toFixed(1)}
                <span style={{ fontSize: 16, fontWeight: 400, color: 'var(--text-muted)', marginLeft: 8 }}>mcd/lx/m²</span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                IRC minimum: <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#E2E8F0' }}>{asset.rl_threshold.toFixed(0)} mcd/lx/m²</span>
              </div>
            </div>

            {/* Progress bar */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
                <span>0 mcd</span><span style={{ color }}>{pct}% of threshold</span><span>500 mcd</span>
              </div>
              <div style={{ height: 8, background: '#1E2D45', borderRadius: 99, overflow: 'hidden', position: 'relative' }}>
                <div style={{ position: 'absolute', left: `${(asset.rl_threshold/500)*100}%`, top: 0, bottom: 0, width: 2, background: '#EF4444', opacity: 0.7 }} />
                <div style={{ height: '100%', width: `${Math.min(parseFloat(pct),100)}%`, background: `linear-gradient(90deg, ${color}66, ${color})`, borderRadius: 99, transition: 'width 1s ease-out' }} />
              </div>
            </div>
          </div>

          {/* Circle progress */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <div style={{ position: 'relative', width: 100, height: 100 }}>
              <CircleProgress pct={parseFloat(pct)} color={color} size={100} />
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 18, fontWeight: 700, color }}>{pct}%</div>
                <div style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase' }}>of IRC</div>
              </div>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Confidence: <span style={{ fontFamily: 'JetBrains Mono, monospace', color: '#E2E8F0', fontWeight: 600 }}>{(asset.confidence_score*100).toFixed(0)}%</span></div>
          </div>
        </div>
      </div>

      {/* 3-column cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 20 }}>

        {/* Card 1 — RL Trend */}
        <div className="card" style={{ padding: 20, gridColumn: trendData.length > 1 ? 'span 2' : 'span 1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#E2E8F0' }}>RL Degradation Trend</div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{trendData.length} readings · same location</span>
          </div>
          {asset.has_predictive_alert && asset.predicted_failure_date && (
            <div style={{ padding: '8px 12px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 8, fontSize: 12, color: '#F59E0B', fontWeight: 600, marginBottom: 12 }}>
              ⚠ Predicted to fall below IRC threshold by {fmt(asset.predicted_failure_date,'dd MMM yyyy')}
            </div>
          )}
          {trendData.length > 1
            ? <RLChart data={trendData} threshold={asset.rl_threshold} />
            : <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>Only 1 reading — trend available after multiple surveys</div>
          }
        </div>

        {/* Card 2 — Asset Info */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: '#E2E8F0', marginBottom: 16 }}>Inspection Details</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              ['Weather', asset.weather_condition||'—'],
              ['GPS Lat', asset.gps_lat.toFixed(6)],
              ['GPS Lon', asset.gps_lon.toFixed(6)],
              ['Inspected', fmt(asset.created_at,'dd MMM yyyy HH:mm')],
              ['Job', `#${asset.job_id}`],
              ['IRC Standard', asset.asset_type.includes('sign') ? 'IRC:67-2012' : 'IRC:35-2015'],
            ].map(([k,v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: 'var(--surface)', borderRadius: 6 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{k}</span>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#E2E8F0', fontWeight: 600, textTransform: 'capitalize' }}>{v}</span>
              </div>
            ))}
            <a href={`https://www.google.com/maps?q=${asset.gps_lat},${asset.gps_lon}`} target="_blank" rel="noopener noreferrer"
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px', background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 6, color: '#3B82F6', fontSize: 12, fontWeight: 600, textDecoration: 'none' }}>
              📍 Open in Google Maps ↗
            </a>
          </div>
        </div>

        {/* Card 3 — Predicted Failure */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: '#E2E8F0', marginBottom: 16 }}>Failure Prediction</div>
          {asset.has_predictive_alert && asset.predicted_failure_date ? (
            <div style={{ textAlign: 'center' }}>
              <div style={{ position: 'relative', width: 120, height: 120, margin: '0 auto 16px' }}>
                <CircleProgress pct={Math.max(0, 100 - parseFloat(pct))} color="#F59E0B" size={120} />
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 28, fontWeight: 800, color: '#F59E0B', lineHeight: 1 }}>
                    {Math.max(0, Math.round((new Date(asset.predicted_failure_date) - new Date()) / 86400000))}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>days</div>
                </div>
              </div>
              <div style={{ fontSize: 13, color: '#F59E0B', fontWeight: 700 }}>Estimated failure in</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{fmt(asset.predicted_failure_date,'dd MMM yyyy')}</div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <div style={{ fontSize: 40, marginBottom: 8 }}>✅</div>
              <div style={{ fontSize: 13, color: '#10B981', fontWeight: 700 }}>No failure predicted</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Asset is within safe degradation range</div>
            </div>
          )}
        </div>
      </div>

      {/* Annotated frame */}
      <div className="card" style={{ overflow: 'hidden', marginBottom: 20 }}>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: '#E2E8F0' }}>Annotated Frame</div>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--surface)', padding: '3px 8px', borderRadius: 4, border: '1px solid var(--border)' }}>YOLOv8n Detection Output</span>
        </div>
        {asset.annotated_image_path ? (
          <img src={`/api/static/annotated/${asset.annotated_image_path.split('/').pop()}`} alt="Annotated" style={{ width: '100%', maxHeight: 300, objectFit: 'contain', background: '#000' }} />
        ) : (
          <div style={{ background: '#0D1525', padding: 16, display: 'flex', justifyContent: 'center' }}>
            <svg viewBox="0 0 640 320" style={{ width: '100%', maxWidth: 580, borderRadius: 8 }}>
              <rect width="640" height="320" fill="#0D1525"/>
              <rect y="140" width="640" height="180" fill="#111827"/>
              {[0,80,160,240,320,400,480,560].map(x => <rect key={x} x={x} y="208" width="50" height="5" fill="#C8B830" rx="2"/>)}
              <rect y="202" width="640" height="3" fill="#334155" rx="1"/>
              <rect y="310" width="640" height="3" fill="#334155" rx="1"/>
              {(() => {
                const c = color
                const lbl = `${asset.asset_type.replace(/_/g,' ')} | ${asset.rl_value.toFixed(0)} mcd`
                return (
                  <g>
                    <rect x="160" y="50" width="220" height="130" fill="none" stroke={c} strokeWidth="2" rx="3"/>
                    <rect x="160" y="30" width={lbl.length*7+12} height="22" fill={c} rx="3"/>
                    <text x="166" y="45" fill="#0A0F1E" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="700">{lbl}</text>
                    <text x="166" y="196" fill={c} fontSize="10" fontFamily="JetBrains Mono, monospace">conf: {(asset.confidence_score*100).toFixed(0)}%</text>
                  </g>
                )
              })()}
              <rect width="640" height="22" fill="#080D1A"/>
              <text x="8" y="15" fill="#00D4AA" fontSize="10" fontFamily="JetBrains Mono, monospace">
                {`YOLOv8n  |  ${(asset.weather_condition||'day').toUpperCase()}  |  ${fmt(asset.frame_timestamp||asset.created_at,'dd MMM yy HH:mm')} UTC  |  IRC:67/35`}
              </text>
            </svg>
          </div>
        )}
      </div>
    </div>
  )
}
