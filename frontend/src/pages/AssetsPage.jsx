import { useEffect, useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { listAssets } from '../api'
import StatusBadge from '../components/StatusBadge'
import { SkeletonTable } from '../components/Skeleton'
import { fmt } from '../utils/fmt'

const ASSET_TYPES = ['traffic_sign_gantry','traffic_sign_shoulder','lane_line','arrow_marking','zebra_crossing','road_stud','delineator']
const ASSET_ICONS = { traffic_sign_gantry:'🚦', traffic_sign_shoulder:'⚠️', lane_line:'🛣️', arrow_marking:'➡️', zebra_crossing:'🦓', road_stud:'💎', delineator:'🔶' }
const MAX_RL = 500

export default function AssetsPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [assets, setAssets] = useState(null)
  const [total, setTotal]   = useState(0)
  const [page, setPage]     = useState(1)
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState('desc')
  const jobId = searchParams.get('job_id')
  const [filters, setFilters] = useState({ asset_type:'', compliance_status:'', search:'' })

  const load = async () => {
    setAssets(null)
    const res = await listAssets({ page, page_size:50, sort_by:sortBy, sort_dir:sortDir, job_id:jobId||undefined, ...Object.fromEntries(Object.entries(filters).filter(([,v])=>v)) })
    setAssets(res.data.data.items)
    setTotal(res.data.data.total)
  }
  useEffect(() => { load() }, [page, sortBy, sortDir, filters, jobId])

  const handleSort = col => { if (sortBy===col) setSortDir(d=>d==='asc'?'desc':'asc'); else { setSortBy(col); setSortDir('asc') } }
  const SortArrow = ({ col }) => <span style={{ color: sortBy===col?'#00D4AA':'#334155', marginLeft: 4, fontSize: 10 }}>{sortBy===col?(sortDir==='asc'?'↑':'↓'):'↕'}</span>

  return (
    <div style={{ padding: 24 }} className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Assets {jobId && <span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text-muted)' }}>— Job #{jobId}</span>}</h1>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{total.toLocaleString()} assets detected</p>
        </div>
      </div>

      {/* Highlight banner */}
      {!jobId && assets && assets.length > 0 && (
        <div className="card" style={{ padding: '12px 16px', marginBottom: 16, borderLeft: '3px solid #00D4AA', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 20 }}>📈</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: '#00D4AA' }}>Key Feature: RL Degradation Trend</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Click any row to see the retroreflectivity trend across 3 quarterly surveys with IRC threshold line and predictive failure date.</div>
          </div>
          <Link to={`/assets/${assets[0]?.id}`} className="btn-primary" style={{ padding: '6px 14px', fontSize: 12, whiteSpace: 'nowrap' }}>View Demo Asset →</Link>
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ padding: '10px 14px', marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <div style={{ position: 'relative' }}>
          <svg style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} width="13" height="13" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          <input placeholder="Search type…" value={filters.search} onChange={e => setFilters(f=>({...f,search:e.target.value}))} className="input" style={{ paddingLeft: 30, width: 160, fontSize: 12 }} />
        </div>
        <select value={filters.asset_type} onChange={e => setFilters(f=>({...f,asset_type:e.target.value}))} className="input" style={{ width:'auto', fontSize:12 }}>
          <option value="">All Types</option>
          {ASSET_TYPES.map(t => <option key={t} value={t}>{ASSET_ICONS[t]} {t.replace(/_/g,' ')}</option>)}
        </select>
        <select value={filters.compliance_status} onChange={e => setFilters(f=>({...f,compliance_status:e.target.value}))} className="input" style={{ width:'auto', fontSize:12 }}>
          <option value="">All Status</option>
          <option value="PASS">✅ PASS</option>
          <option value="WARNING">⚠️ WARNING</option>
          <option value="FAIL">🔴 FAIL</option>
        </select>
        {Object.values(filters).some(Boolean) && (
          <button onClick={() => { setFilters({asset_type:'',compliance_status:'',search:''}); setPage(1) }} style={{ fontSize: 11, color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>✕ Clear</button>
        )}
      </div>

      <div className="card">
        <div style={{ overflowX: 'auto' }}>
          <table className="ra-table">
            <thead>
              <tr>
                {[['id','ID'],['asset_type','Type'],['rl_value','RL Value'],['rl_threshold','Threshold'],['compliance_status','Status'],['gps_lat','Location'],['created_at','Date'],['','']].map(([k,l]) => (
                  <th key={l} onClick={() => k && handleSort(k)} style={{ cursor: k?'pointer':'default' }}>
                    {l}{k && <SortArrow col={k} />}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {assets === null ? (
                <tr><td colSpan={8} style={{ padding: 24 }}><SkeletonTable rows={8} cols={8} /></td></tr>
              ) : assets.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>No assets found</td></tr>
              ) : assets.map(a => (
                <tr key={a.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/assets/${a.id}`)}>
                  <td><span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#334155', background: '#0D1525', padding: '2px 6px', borderRadius: 4 }}>#{a.id}</span></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>{ASSET_ICONS[a.asset_type]||'📍'}</span>
                      <span style={{ textTransform: 'capitalize', color: '#E2E8F0' }}>{a.asset_type.replace(/_/g,' ')}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#E2E8F0' }}>{a.rl_value.toFixed(1)}</span>
                      <div style={{ width: 48, height: 4, background: '#1E2D45', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${Math.min(a.rl_value/MAX_RL*100,100)}%`, background: a.compliance_status==='PASS'?'#10B981':a.compliance_status==='WARNING'?'#F59E0B':'#EF4444', borderRadius: 99 }} />
                      </div>
                    </div>
                  </td>
                  <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#64748B' }}>{a.rl_threshold.toFixed(0)}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <StatusBadge status={a.compliance_status} />
                      {a.has_predictive_alert && <span title="Predictive alert" style={{ color: '#F59E0B', fontSize: 12 }}>⚠</span>}
                    </div>
                  </td>
                  <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#64748B' }}>{a.gps_lat.toFixed(4)}, {a.gps_lon.toFixed(4)}</td>
                  <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#64748B' }}>{fmt(a.created_at,'dd MMM yy')}</td>
                  <td>
                    <span style={{ fontSize: 11, color: '#00D4AA', fontWeight: 700 }}>→</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', borderTop: '1px solid var(--border)' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Page {page} of {Math.ceil(total/50)||1}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn-secondary" style={{ padding:'5px 12px', fontSize:12 }}>← Prev</button>
            <button onClick={() => setPage(p=>p+1)} disabled={page*50>=total} className="btn-secondary" style={{ padding:'5px 12px', fontSize:12 }}>Next →</button>
          </div>
        </div>
      </div>
    </div>
  )
}
