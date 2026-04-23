import { useEffect, useState, useRef, useCallback } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet'
import { getMapAssets } from '../api'
import StatsBar from '../components/StatsBar'
import { fmt } from '../utils/fmt'
import 'leaflet/dist/leaflet.css'

const MAP_CENTER = [20.5937, 78.9629]  // India centre — initial wide view
const MAP_ZOOM   = 4                   // Zoomed out to show all of India

// NH-44 midpoint (Nagpur) — fly-in destination
const FLY_TARGET = [21.1458, 79.0882]
const FLY_ZOOM   = 7

// CartoDB Dark Matter — correct current URL
const DARK_TILES       = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
const DARK_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'

const S_COLOR = { PASS: '#10B981', WARNING: '#F59E0B', FAIL: '#EF4444' }
const ASSET_ICONS = { traffic_sign_gantry:'🚦', traffic_sign_shoulder:'⚠️', lane_line:'🛣️', arrow_marking:'➡️', zebra_crossing:'🦓', road_stud:'💎', delineator:'🔶' }
const ASSET_TYPES = ['traffic_sign_gantry','traffic_sign_shoulder','lane_line','arrow_marking','zebra_crossing','road_stud','delineator']

// ── Fly-in animation — runs once on first load ────────────────────────────────
function FlyIn() {
  const map = useMap()
  useEffect(() => {
    // Short delay so the map tiles have a moment to render before flying
    const timer = setTimeout(() => {
      map.flyTo(FLY_TARGET, FLY_ZOOM, {
        animate: true,
        duration: 2,          // 2 seconds
        easeLinearity: 0.25,  // smooth ease-in-out curve
      })
    }, 600)
    return () => clearTimeout(timer)
  }, []) // empty deps — runs once only
  return null
}

function HeatmapLayer({ assets, enabled }) {
  const map = useMap()
  const ref = useRef(null)
  useEffect(() => {
    if (!enabled || !assets.length) { if (ref.current) { map.removeLayer(ref.current); ref.current = null } return }
    if (ref.current) map.removeLayer(ref.current)
    const L = window.L
    const group = L.layerGroup()
    assets.filter(a => a.compliance_status === 'FAIL').forEach(a => {
      L.circleMarker([a.gps_lat, a.gps_lon], { radius: 25, fillColor: '#EF4444', fillOpacity: 0.08, stroke: false }).addTo(group)
    })
    group.addTo(map)
    ref.current = group
    return () => { if (ref.current) map.removeLayer(ref.current) }
  }, [assets, enabled, map])
  return null
}

function MapOverlay({ loading, count }) {
  if (!loading && count > 0) return null
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(10,15,30,0.75)', backdropFilter: 'blur(4px)' }}>
      <div className="card" style={{ padding: '28px 36px', textAlign: 'center', minWidth: 260 }}>
        <div style={{ width: 44, height: 44, margin: '0 auto 14px', position: 'relative' }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '3px solid #1E2D45' }} />
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '3px solid #00D4AA', borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} />
        </div>
        <div style={{ color: '#E2E8F0', fontWeight: 700, fontSize: 14 }}>{loading ? 'Loading NH-44 Assets…' : 'No assets found'}</div>
        <div style={{ color: '#64748B', fontSize: 12, marginTop: 6 }}>{loading ? '1,500 inspection readings along NH-44' : 'Try clearing filters'}</div>
      </div>
    </div>
  )
}

function AssetPopup({ a }) {
  const isFail = a.compliance_status === 'FAIL'
  const isWarn = a.compliance_status === 'WARNING'
  const pct = Math.min(((a.rl_value / a.rl_threshold) * 100), 150).toFixed(0)
  const barPct = Math.min((a.rl_value / a.rl_threshold) * 100, 100)
  const color = S_COLOR[a.compliance_status]

  return (
    <div style={{ width: 260, fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <div style={{ padding: '12px 14px 10px', borderBottom: '1px solid #1E2D45', background: 'rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 18 }}>{ASSET_ICONS[a.asset_type] || '📍'}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: '#F1F5F9', textTransform: 'capitalize' }}>{a.asset_type.replace(/_/g,' ')}</div>
            <div style={{ fontSize: 10, color: '#64748B', fontFamily: 'JetBrains Mono, monospace' }}>#{a.id} · Job #{a.job_id}</div>
          </div>
          <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: 10, fontWeight: 700, color, background: `${color}18`, border: `1px solid ${color}40` }}>{a.compliance_status}</span>
        </div>
      </div>

      {/* RL Value */}
      <div style={{ padding: '12px 14px 8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 9, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 2 }}>RL Value</div>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 28, fontWeight: 700, color, lineHeight: 1 }}>
              {a.rl_value.toFixed(1)}
              <span style={{ fontSize: 10, fontWeight: 400, color: '#64748B', marginLeft: 4 }}>mcd/lx/m²</span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 9, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 2 }}>vs IRC Min</div>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 20, fontWeight: 700, color }}>{pct}%</div>
          </div>
        </div>

        {/* Gauge bar */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#64748B', marginBottom: 4 }}>
            <span>0</span><span>IRC Min: {a.rl_threshold.toFixed(0)}</span><span>Max</span>
          </div>
          <div style={{ height: 6, background: '#1E2D45', borderRadius: 99, overflow: 'hidden', position: 'relative' }}>
            <div style={{ position: 'absolute', left: `${(a.rl_threshold / (a.rl_threshold * 1.5)) * 100}%`, top: 0, bottom: 0, width: 1, background: '#EF4444', opacity: 0.6 }} />
            <div style={{ height: '100%', width: `${barPct}%`, background: `linear-gradient(90deg, ${color}88, ${color})`, borderRadius: 99, transition: 'width 0.5s' }} />
          </div>
        </div>

        {/* Meta */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 8px', fontSize: 11 }}>
          <div style={{ color: '#64748B' }}>Weather</div>
          <div style={{ color: '#E2E8F0', textTransform: 'capitalize' }}>{a.weather_condition || '—'}</div>
          <div style={{ color: '#64748B' }}>GPS</div>
          <div style={{ color: '#E2E8F0', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}>{a.gps_lat.toFixed(4)}, {a.gps_lon.toFixed(4)}</div>
          {a.frame_timestamp && <>
            <div style={{ color: '#64748B' }}>Inspected</div>
            <div style={{ color: '#E2E8F0' }}>{fmt(a.frame_timestamp, 'dd MMM yy')}</div>
          </>}
        </div>

        {isFail && (
          <div style={{ marginTop: 8, padding: '6px 10px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 6, fontSize: 11, color: '#EF4444', fontWeight: 600 }}>
            ⛔ Below IRC minimum — maintenance required
          </div>
        )}
        {a.has_predictive_alert && (
          <div style={{ marginTop: 6, padding: '6px 10px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 6, fontSize: 11, color: '#F59E0B', fontWeight: 600 }}>
            ⚠ Predictive failure alert active
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ padding: '8px 14px', borderTop: '1px solid #1E2D45', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <a href={`https://www.google.com/maps?q=${a.gps_lat},${a.gps_lon}`} target="_blank" rel="noopener noreferrer"
          style={{ fontSize: 11, color: '#3B82F6', textDecoration: 'none' }}>📍 Maps ↗</a>
        <a href={`/assets/${a.id}`}
          style={{ fontSize: 11, color: '#00D4AA', fontWeight: 700, textDecoration: 'none', padding: '4px 10px', background: 'rgba(0,212,170,0.1)', borderRadius: 6, border: '1px solid rgba(0,212,170,0.2)' }}>
          View Detail + Trend →
        </a>
      </div>
    </div>
  )
}

export default function MapView() {
  const [assets, setAssets]   = useState([])
  const [loading, setLoading] = useState(true)
  const [heatmap, setHeatmap] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [filters, setFilters] = useState({ asset_type:'', compliance_status:'', date_from:'', date_to:'', job_id:'' })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([,v]) => v))
      const res = await getMapAssets({ ...params, limit: 2000 })
      setAssets(res.data.data)
    } finally { setLoading(false) }
  }, [filters])

  useEffect(() => { load() }, [load])

  const counts = assets.reduce((acc, a) => { acc[a.compliance_status] = (acc[a.compliance_status]||0)+1; return acc }, {})
  const hasFilters = Object.values(filters).some(Boolean)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <StatsBar />

      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px', background: 'var(--surface)', borderBottom: '1px solid var(--border)', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 12 }}>
          {loading ? (
            <><div className="skeleton" style={{ width: 80, height: 14 }} /><div className="skeleton" style={{ width: 80, height: 14 }} /><div className="skeleton" style={{ width: 70, height: 14 }} /></>
          ) : (
            <>
              {[['PASS', '#10B981'], ['WARNING', '#F59E0B'], ['FAIL', '#EF4444']].map(([s, c]) => (
                <span key={s} style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'JetBrains Mono, monospace', fontWeight: 600, color: c }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: c, display: 'inline-block' }} />
                  {s}: {counts[s] || 0}
                </span>
              ))}
              <span style={{ color: '#334155', fontSize: 11 }}>· {assets.length.toLocaleString()} total</span>
            </>
          )}
        </div>
        <div style={{ flex: 1 }} />
        <button onClick={() => setHeatmap(h => !h)}
          style={{ padding: '6px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer', border: '1px solid', transition: 'all 0.15s',
            background: heatmap ? 'rgba(239,68,68,0.12)' : 'var(--card)',
            color: heatmap ? '#EF4444' : '#64748B',
            borderColor: heatmap ? 'rgba(239,68,68,0.3)' : 'var(--border)',
          }}>🔥 Heatmap {heatmap ? 'ON' : 'OFF'}</button>
        <button onClick={() => setFilterOpen(o => !o)}
          style={{ padding: '6px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer', border: '1px solid', transition: 'all 0.15s',
            background: hasFilters ? 'rgba(0,212,170,0.1)' : 'var(--card)',
            color: hasFilters ? '#00D4AA' : '#64748B',
            borderColor: hasFilters ? 'rgba(0,212,170,0.3)' : 'var(--border)',
          }}>⚙ Filters {hasFilters ? '●' : ''}</button>
      </div>

      {/* Filter panel */}
      {filterOpen && (
        <div style={{ padding: '10px 16px', background: '#0D1525', borderBottom: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <select value={filters.asset_type} onChange={e => setFilters(f => ({...f, asset_type: e.target.value}))} className="input" style={{ width: 'auto', fontSize: 12 }}>
            <option value="">All Types</option>
            {ASSET_TYPES.map(t => <option key={t} value={t}>{ASSET_ICONS[t]} {t.replace(/_/g,' ')}</option>)}
          </select>
          <select value={filters.compliance_status} onChange={e => setFilters(f => ({...f, compliance_status: e.target.value}))} className="input" style={{ width: 'auto', fontSize: 12 }}>
            <option value="">All Status</option>
            <option value="PASS">✅ PASS</option>
            <option value="WARNING">⚠️ WARNING</option>
            <option value="FAIL">🔴 FAIL</option>
          </select>
          <input type="date" value={filters.date_from} onChange={e => setFilters(f => ({...f, date_from: e.target.value}))} className="input" style={{ width: 'auto', fontSize: 12 }} />
          <input type="date" value={filters.date_to} onChange={e => setFilters(f => ({...f, date_to: e.target.value}))} className="input" style={{ width: 'auto', fontSize: 12 }} />
          <input type="number" placeholder="Job ID" value={filters.job_id} onChange={e => setFilters(f => ({...f, job_id: e.target.value}))} className="input" style={{ width: 80, fontSize: 12 }} />
          {hasFilters && <button onClick={() => setFilters({asset_type:'',compliance_status:'',date_from:'',date_to:'',job_id:''})} style={{ fontSize: 11, color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>✕ Clear</button>}
          <button onClick={load} className="btn-primary" style={{ padding: '6px 14px', fontSize: 11 }}>Apply Filters</button>
        </div>
      )}

      {/* Map */}
      <div style={{ flex: 1, position: 'relative' }}>
        <MapOverlay loading={loading} count={assets.length} />
        <MapContainer center={MAP_CENTER} zoom={MAP_ZOOM} style={{ height: '100%', width: '100%' }}>
          <TileLayer attribution={DARK_ATTRIBUTION} url={DARK_TILES} subdomains={['a','b','c','d']} />
          <FlyIn />
          <HeatmapLayer assets={assets} enabled={heatmap} />
          {assets.map(a => (
            <CircleMarker key={a.id} center={[a.gps_lat, a.gps_lon]}
              radius={a.compliance_status === 'FAIL' ? 9 : 7}
              pathOptions={{ fillColor: S_COLOR[a.compliance_status]||'#64748B', fillOpacity: a.compliance_status==='FAIL'?0.95:0.8, color: '#0A0F1E', weight: 1.5 }}>
              <Popup maxWidth={280}><AssetPopup a={a} /></Popup>
            </CircleMarker>
          ))}
        </MapContainer>

        {/* Legend */}
        {!loading && assets.length > 0 && (
          <div style={{ position: 'absolute', bottom: 20, left: 16, zIndex: 999 }} className="card" style2={{ padding: '12px 16px' }}>
            <div className="card" style={{ padding: '12px 16px' }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>IRC Compliance</div>
              {[['#10B981','PASS — RL ≥ threshold'],['#F59E0B','WARNING — within 20%'],['#EF4444','FAIL — immediate action']].map(([c,l]) => (
                <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, fontSize: 11, color: '#94A3B8' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: c, flexShrink: 0 }} />{l}
                </div>
              ))}
              <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #1E2D45', fontSize: 9, color: '#334155' }}>IRC:67-2012 · IRC:35-2015</div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
