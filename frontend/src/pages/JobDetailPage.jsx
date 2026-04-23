import { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getJobStatus, cancelJob, downloadJobReport, bulkExportWorkOrders } from '../api'
import JobStatusBadge from '../components/JobStatusBadge'
import { SkeletonCard } from '../components/Skeleton'

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href=url; a.download=filename; a.click()
  URL.revokeObjectURL(url)
}

const STAT_CARDS = [
  { key:'total',   label:'Detected',  color:'#00D4AA', icon:'◈' },
  { key:'PASS',    label:'Pass',      color:'#10B981', icon:'✓' },
  { key:'WARNING', label:'Warning',   color:'#F59E0B', icon:'⚠' },
  { key:'FAIL',    label:'Fail',      color:'#EF4444', icon:'✕' },
]

export default function JobDetailPage() {
  const { id } = useParams()
  const [status, setStatus]     = useState(null)
  const [cancelling, setCancelling] = useState(false)
  const intervalRef = useRef(null)

  const fetchStatus = async () => {
    try {
      const res = await getJobStatus(id)
      setStatus(res.data.data)
      if (['completed','failed','cancelled'].includes(res.data.data.status)) {
        clearInterval(intervalRef.current)
        if (res.data.data.status === 'completed') toast.success('Job completed!')
      }
    } catch { clearInterval(intervalRef.current) }
  }

  useEffect(() => {
    fetchStatus()
    intervalRef.current = setInterval(fetchStatus, 2000)
    return () => clearInterval(intervalRef.current)
  }, [id])

  const handleCancel = async () => {
    setCancelling(true)
    try { await cancelJob(id); toast.success('Job cancelled'); fetchStatus() }
    finally { setCancelling(false) }
  }

  const handleReport = async () => {
    const tid = toast.loading('Generating report…')
    try { const res = await downloadJobReport(id); downloadBlob(res.data, `report_job_${id}.pdf`); toast.success('Report downloaded!', { id: tid }) }
    catch { toast.dismiss(tid) }
  }

  const handleZip = async () => {
    const tid = toast.loading('Preparing ZIP…')
    try { const res = await bulkExportWorkOrders(parseInt(id)); downloadBlob(res.data, `work_orders_job_${id}.zip`); toast.success('Export ready!', { id: tid }) }
    catch { toast.dismiss(tid) }
  }

  if (!status) return <div style={{ padding: 24 }}><SkeletonCard rows={8} /></div>

  const { asset_counts: ac } = status
  const isActive = ['pending','processing'].includes(status.status)

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }} className="fade-in">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h1 className="page-title">Job #{id}</h1>
            <JobStatusBadge status={status.status} />
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, fontFamily: 'JetBrains Mono, monospace' }}>
            {status.processed_frames.toLocaleString()} / {status.total_frames.toLocaleString()} frames processed
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {isActive && (
            <button onClick={handleCancel} disabled={cancelling} className="btn-danger">
              <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              {cancelling ? 'Cancelling…' : 'Cancel Job'}
            </button>
          )}
          {status.status === 'completed' && (
            <>
              <button onClick={handleReport} className="btn-secondary">
                <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                PDF Report
              </button>
              <button onClick={handleZip} className="btn-secondary">
                <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                Work Orders ZIP
              </button>
            </>
          )}
        </div>
      </div>

      {/* Progress */}
      <div className="card" style={{ padding: 24, marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontWeight: 700, fontSize: 14, color: '#E2E8F0' }}>Processing Progress</span>
          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 24, fontWeight: 800, color: '#00D4AA' }}>{status.progress_pct}%</span>
        </div>
        <div style={{ height: 8, background: '#1E2D45', borderRadius: 99, overflow: 'hidden' }}>
          <div style={{
            height: '100%', borderRadius: 99, transition: 'width 0.7s ease-out',
            width: `${status.progress_pct}%`,
            background: status.status==='failed' ? 'linear-gradient(90deg,#EF4444,#DC2626)' : status.status==='completed' ? 'linear-gradient(90deg,#10B981,#059669)' : 'linear-gradient(90deg,#00D4AA,#0EA5E9)',
          }} />
        </div>
        {isActive && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12, color: '#64748B' }}>
            <span className="pulse-teal" />
            Auto-refreshing every 2 seconds…
          </div>
        )}
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        {STAT_CARDS.map(({ key, label, color, icon }) => (
          <div key={key} className="card" style={{ padding: 20, borderTop: `3px solid ${color}` }}>
            <div style={{ fontSize: 20, marginBottom: 4 }}>{icon}</div>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 32, fontWeight: 800, color }}>{ac[key] ?? 0}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, fontWeight: 500 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Latest frame */}
      {status.latest_annotated_frame && (
        <div className="card" style={{ overflow: 'hidden', marginBottom: 20 }}>
          <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="pulse-teal" />
            <span style={{ fontWeight: 700, fontSize: 14, color: '#E2E8F0' }}>Live Annotated Frame</span>
          </div>
          <img src={status.latest_annotated_frame} alt="Latest frame" style={{ width: '100%', maxHeight: 300, objectFit: 'contain', background: '#000' }} />
        </div>
      )}

      {/* Links */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Link to={`/assets?job_id=${id}`} className="btn-secondary">
          <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
          View All Assets
        </Link>
        <Link to={`/work-orders?job_id=${id}`} className="btn-secondary">
          <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          Work Orders
        </Link>
      </div>
    </div>
  )
}
