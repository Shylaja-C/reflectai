import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { uploadJob } from '../api'

export default function UploadPage() {
  const [files, setFiles]     = useState([])
  const [name, setName]       = useState('')
  const [highway, setHighway] = useState('NH-44')
  const [uploading, setUploading] = useState(false)
  const navigate = useNavigate()

  const onDrop = useCallback(accepted => setFiles(p => [...p, ...accepted]), [])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'video/mp4':['.mp4'], 'image/jpeg':['.jpg','.jpeg'], 'image/png':['.png'] },
    multiple: true,
  })

  const removeFile = i => setFiles(f => f.filter((_,j) => j!==i))

  const handleSubmit = async e => {
    e.preventDefault()
    if (!files.length) { toast.error('Add at least one file'); return }
    if (!name.trim()) { toast.error('Enter a job name'); return }
    const fd = new FormData()
    fd.append('name', name); fd.append('highway_name', highway)
    files.forEach(f => fd.append('files', f))
    setUploading(true)
    try { const res = await uploadJob(fd); toast.success('Job started!'); navigate(`/jobs/${res.data.data.id}`) }
    catch {} finally { setUploading(false) }
  }

  const fmtSize = b => b < 1048576 ? `${(b/1024).toFixed(1)} KB` : `${(b/1048576).toFixed(1)} MB`

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }} className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Upload Inspection Files</h1>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Upload MP4 video or images from vehicle-mounted or drone cameras</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

          {/* Left — Upload zone */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card" style={{ padding: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 16 }}>Step 1 — Job Details</div>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Job Name *</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. NH-44 Survey Q1 2025" className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Highway *</label>
                <input value={highway} onChange={e => setHighway(e.target.value)} placeholder="e.g. NH-44" className="input" />
              </div>
            </div>

            <div className="card" style={{ padding: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 16 }}>Step 2 — Upload Files</div>

              {/* Dropzone with marching ants */}
              <div {...getRootProps()} style={{
                border: `2px dashed ${isDragActive ? '#00D4AA' : '#1E2D45'}`,
                borderRadius: 12, padding: '36px 20px', textAlign: 'center', cursor: 'pointer',
                background: isDragActive ? 'rgba(0,212,170,0.05)' : 'var(--surface)',
                transition: 'all 0.2s',
                transform: isDragActive ? 'scale(1.01)' : 'scale(1)',
              }}>
                <input {...getInputProps()} />
                <div style={{ width: 48, height: 48, margin: '0 auto 12px', borderRadius: 12, background: isDragActive ? 'rgba(0,212,170,0.15)' : '#1E2D45', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}>
                  <svg width="22" height="22" fill="none" stroke={isDragActive ? '#00D4AA' : '#64748B'} strokeWidth={1.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/>
                  </svg>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14, color: isDragActive ? '#00D4AA' : '#E2E8F0' }}>
                  {isDragActive ? 'Drop files here…' : 'Drag & drop files'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>MP4 · JPG · PNG — multiple files supported</div>
              </div>

              {/* File list */}
              {files.length > 0 && (
                <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {files.map((f, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: f.type.startsWith('video') ? 'rgba(139,92,246,0.15)' : 'rgba(0,212,170,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>
                        {f.type.startsWith('video') ? '🎬' : '🖼️'}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#E2E8F0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>{fmtSize(f.size)}</div>
                      </div>
                      <button type="button" onClick={() => removeFile(i)}
                        style={{ width: 24, height: 24, borderRadius: 6, background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'color 0.15s' }}
                        onMouseEnter={e => e.currentTarget.style.color='#EF4444'}
                        onMouseLeave={e => e.currentTarget.style.color='#64748B'}
                      >✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" disabled={uploading || !files.length || !name.trim()} className="btn-primary" style={{ justifyContent: 'center', padding: '12px', fontSize: 14 }}>
              {uploading ? (
                <><svg className="animate-spin" width="14" height="14" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.3"/><path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Uploading…</>
              ) : `Submit Job · ${files.length} file${files.length!==1?'s':''}`}
            </button>
          </div>

          {/* Right — Processing info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card" style={{ padding: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 16 }}>AI Processing Pipeline</div>
              {[
                { icon:'🌤️', label:'Weather Classification', desc:'Day / Night / Fog / Rain detection', color:'#3B82F6' },
                { icon:'🔬', label:'CLAHE Pre-processing', desc:'Adaptive contrast enhancement', color:'#8B5CF6' },
                { icon:'🎯', label:'YOLOv8 Detection', desc:'Road asset bounding box detection', color:'#00D4AA' },
                { icon:'📊', label:'RL Estimation', desc:'Physics-based retroreflectivity model', color:'#F59E0B' },
                { icon:'✅', label:'IRC Compliance Check', desc:'IRC:67-2012 / IRC:35-2015 thresholds', color:'#10B981' },
              ].map((step, i) => (
                <div key={i} style={{ display: 'flex', gap: 12, marginBottom: i < 4 ? 16 : 0, position: 'relative' }}>
                  {i < 4 && <div style={{ position: 'absolute', left: 16, top: 32, bottom: -16, width: 1, background: '#1E2D45' }} />}
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: `${step.color}18`, border: `1px solid ${step.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0, zIndex: 1 }}>
                    {step.icon}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#E2E8F0' }}>{step.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{step.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="card" style={{ padding: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>Supported Formats</div>
              {[['MP4 Video','Vehicle/drone footage, any resolution','🎬'],['JPEG / PNG','Individual frame images','🖼️'],['GPS CSV','timestamp, lat, lon columns','📍']].map(([t,d,i]) => (
                <div key={t} style={{ display: 'flex', gap: 10, marginBottom: 10, padding: '8px 10px', background: 'var(--surface)', borderRadius: 8 }}>
                  <span style={{ fontSize: 16 }}>{i}</span>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#E2E8F0' }}>{t}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
