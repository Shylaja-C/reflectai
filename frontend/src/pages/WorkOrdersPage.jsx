import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { listWorkOrders, downloadWorkOrder, bulkExportWorkOrders } from '../api'
import { SkeletonTable } from '../components/Skeleton'
import { fmt } from '../utils/fmt'

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href=url; a.download=filename; a.click()
  URL.revokeObjectURL(url)
}

const ASSET_ICONS = { traffic_sign_gantry:'🚦', traffic_sign_shoulder:'⚠️', lane_line:'🛣️', arrow_marking:'➡️', zebra_crossing:'🦓', road_stud:'💎', delineator:'🔶' }

export default function WorkOrdersPage() {
  const [searchParams] = useSearchParams()
  const jobId = searchParams.get('job_id')
  const [orders, setOrders] = useState(null)
  const [total, setTotal]   = useState(0)
  const [page, setPage]     = useState(1)
  const [selected, setSelected] = useState(new Set())

  const load = async () => {
    setOrders(null)
    const res = await listWorkOrders({ page, page_size:50, job_id:jobId||undefined })
    setOrders(res.data.data.items)
    setTotal(res.data.data.total)
  }
  useEffect(() => { load() }, [page, jobId])

  const handleDownload = async id => {
    const tid = toast.loading(`Generating Work Order #${id}…`)
    try {
      const res = await downloadWorkOrder(id)
      downloadBlob(res.data, `work_order_${id}.pdf`)
      toast.success(`Work Order #${id} exported`, { id: tid })
    } catch { toast.dismiss(tid) }
  }

  const handleBulkExport = async () => {
    if (!jobId) { toast.error('Select a job first'); return }
    const tid = toast.loading('Preparing ZIP…')
    try {
      const res = await bulkExportWorkOrders(parseInt(jobId))
      downloadBlob(res.data, `work_orders_job_${jobId}.zip`)
      toast.success('Export ready!', { id: tid })
    } catch { toast.dismiss(tid) }
  }

  const toggleAll = () => {
    if (!orders) return
    if (selected.size === orders.length) setSelected(new Set())
    else setSelected(new Set(orders.map(o => o.id)))
  }

  return (
    <div style={{ padding: 24 }} className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Work Orders {jobId && <span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text-muted)' }}>— Job #{jobId}</span>}</h1>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{total} maintenance tasks · auto-generated for FAIL assets</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {selected.size > 0 && (
            <button className="btn-danger" style={{ padding: '7px 14px', fontSize: 12 }}>
              ↓ Export {selected.size} Selected
            </button>
          )}
          {jobId && (
            <button onClick={handleBulkExport} className="btn-primary" style={{ padding: '7px 14px', fontSize: 12 }}>
              <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
              Export All ZIP
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div style={{ overflowX: 'auto' }}>
          <table className="ra-table">
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input type="checkbox" checked={orders && selected.size===orders.length && orders.length>0} onChange={toggleAll}
                    style={{ accentColor: '#00D4AA', cursor: 'pointer' }} />
                </th>
                {['WO #','Asset','Type','RL Value','vs Threshold','Location','Date','Status','Action'].map(h => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {orders === null ? (
                <tr><td colSpan={10} style={{ padding: 24 }}><SkeletonTable rows={6} cols={9} /></td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={10} style={{ padding: 48, textAlign: 'center' }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
                  <div style={{ color: 'var(--text-muted)', fontWeight: 600 }}>No work orders found</div>
                  <div style={{ fontSize: 12, color: '#334155', marginTop: 4 }}>Work orders are auto-generated for FAIL assets</div>
                </td></tr>
              ) : orders.map(wo => {
                const deficit = wo.asset ? ((wo.asset.rl_threshold - wo.asset.rl_value) / wo.asset.rl_threshold * 100).toFixed(0) : null
                return (
                  <tr key={wo.id} style={{ borderLeft: '3px solid rgba(239,68,68,0.4)' }}>
                    <td>
                      <input type="checkbox" checked={selected.has(wo.id)} onChange={() => {
                        const s = new Set(selected)
                        s.has(wo.id) ? s.delete(wo.id) : s.add(wo.id)
                        setSelected(s)
                      }} style={{ accentColor: '#00D4AA', cursor: 'pointer' }} />
                    </td>
                    <td><span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#334155', background: '#0D1525', padding: '2px 6px', borderRadius: 4 }}>#{wo.id}</span></td>
                    <td><span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#64748B' }}>#{wo.asset_id}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{ASSET_ICONS[wo.asset?.asset_type]||'📍'}</span>
                        <span style={{ textTransform: 'capitalize', fontSize: 12, color: '#E2E8F0' }}>{wo.asset?.asset_type?.replace(/_/g,' ')||'—'}</span>
                      </div>
                    </td>
                    <td><span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#EF4444' }}>{wo.asset?.rl_value?.toFixed(1)||'—'}</span></td>
                    <td>
                      {deficit && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 99, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#EF4444', fontSize: 11, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                          ↓ -{deficit}%
                        </span>
                      )}
                    </td>
                    <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#64748B' }}>
                      {wo.asset ? `${wo.asset.gps_lat?.toFixed(4)}, ${wo.asset.gps_lon?.toFixed(4)}` : '—'}
                    </td>
                    <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#64748B' }}>{fmt(wo.created_at,'dd MMM yy')}</td>
                    <td>
                      {wo.is_exported
                        ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: '#10B981' }}><span style={{ width: 5, height: 5, borderRadius: '50%', background: '#10B981', display: 'inline-block' }}/>Exported</span>
                        : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: '#64748B' }}><span style={{ width: 5, height: 5, borderRadius: '50%', background: '#64748B', display: 'inline-block' }}/>Pending</span>
                      }
                    </td>
                    <td>
                      <button onClick={() => handleDownload(wo.id)}
                        style={{ padding: '3px 10px', borderRadius: 99, fontSize: 11, fontWeight: 700, cursor: 'pointer', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#EF4444', transition: 'all 0.15s' }}
                        onMouseEnter={e => e.currentTarget.style.background='rgba(239,68,68,0.2)'}
                        onMouseLeave={e => e.currentTarget.style.background='rgba(239,68,68,0.1)'}
                      >↓ PDF</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', borderTop: '1px solid var(--border)' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{total} total work orders</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn-secondary" style={{ padding:'5px 12px', fontSize:12 }}>← Prev</button>
            <button onClick={() => setPage(p=>p+1)} disabled={page*50>=total} className="btn-secondary" style={{ padding:'5px 12px', fontSize:12 }}>Next →</button>
          </div>
        </div>
      </div>
    </div>
  )
}
