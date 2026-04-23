import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listJobs } from '../api'
import JobStatusBadge from '../components/JobStatusBadge'
import { SkeletonTable } from '../components/Skeleton'
import { fmt } from '../utils/fmt'

export default function JobsPage() {
  const [jobs, setJobs]   = useState(null)
  const [total, setTotal] = useState(0)
  const [page, setPage]   = useState(0)
  const PAGE = 20

  useEffect(() => {
    listJobs(page * PAGE, PAGE).then(r => { setJobs(r.data.data.items); setTotal(r.data.data.total) })
  }, [page])

  return (
    <div style={{ padding: 24 }} className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Inspection Jobs</h1>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{total} survey runs on record</p>
        </div>
        <Link to="/upload" className="btn-primary">
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>
          New Job
        </Link>
      </div>

      <div className="card">
        <table className="ra-table">
          <thead>
            <tr>
              {['ID','Job Name','Highway','Status','Progress','Created',''].map(h => <th key={h}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {jobs === null ? (
              <tr><td colSpan={7} style={{ padding: 24 }}><SkeletonTable rows={6} cols={7} /></td></tr>
            ) : jobs.length === 0 ? (
              <tr><td colSpan={7} style={{ padding: 48, textAlign: 'center' }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
                <div style={{ color: 'var(--text-muted)', fontWeight: 600 }}>No jobs yet</div>
                <Link to="/upload" style={{ color: '#00D4AA', fontSize: 13, marginTop: 6, display: 'inline-block' }}>Upload your first inspection →</Link>
              </td></tr>
            ) : jobs.map(job => {
              const pct = job.total_frames > 0 ? Math.round(job.processed_frames / job.total_frames * 100) : 0
              return (
                <tr key={job.id}>
                  <td><span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#334155', background: '#0D1525', padding: '2px 6px', borderRadius: 4 }}>#{job.id}</span></td>
                  <td style={{ fontWeight: 600, color: '#E2E8F0' }}>{job.name}</td>
                  <td><span style={{ padding: '2px 8px', borderRadius: 99, background: 'rgba(0,212,170,0.08)', border: '1px solid rgba(0,212,170,0.2)', color: '#00D4AA', fontSize: 11, fontWeight: 600 }}>{job.highway_name}</span></td>
                  <td><JobStatusBadge status={job.status} /></td>
                  <td style={{ minWidth: 140 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ flex: 1, height: 4, background: '#1E2D45', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: job.status==='completed'?'#10B981':job.status==='failed'?'#EF4444':'#00D4AA', borderRadius: 99, transition: 'width 0.5s' }} />
                      </div>
                      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#64748B', width: 32, textAlign: 'right' }}>{pct}%</span>
                    </div>
                  </td>
                  <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#64748B' }}>{fmt(job.created_at, 'dd MMM yyyy HH:mm')}</td>
                  <td>
                    <Link to={`/jobs/${job.id}`} style={{ fontSize: 11, fontWeight: 700, color: '#00D4AA', textDecoration: 'none', padding: '4px 10px', background: 'rgba(0,212,170,0.08)', borderRadius: 6, border: '1px solid rgba(0,212,170,0.2)' }}>
                      View →
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {total > PAGE && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', borderTop: '1px solid var(--border)' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{total} total · Page {page+1}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setPage(p => Math.max(0,p-1))} disabled={page===0} className="btn-secondary" style={{ padding: '5px 12px', fontSize: 12 }}>← Prev</button>
              <button onClick={() => setPage(p => p+1)} disabled={(page+1)*PAGE>=total} className="btn-secondary" style={{ padding: '5px 12px', fontSize: 12 }}>Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
