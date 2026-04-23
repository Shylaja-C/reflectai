import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { login } from '../api'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const [email, setEmail]       = useState('admin@reflectai.in')
  const [password, setPassword] = useState('ReflectAI@2024')
  const [loading, setLoading]   = useState(false)
  const { signIn } = useAuth()
  const navigate   = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await login(email, password)
      const { access_token, user } = res.data.data
      signIn(access_token, user)
      toast.success('Access granted')
      navigate('/')
    } catch {} finally { setLoading(false) }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', padding: 20, position: 'relative', overflow: 'hidden',
    }}>
      {/* Background grid */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.03,
        backgroundImage: 'linear-gradient(#00D4AA 1px,transparent 1px),linear-gradient(90deg,#00D4AA 1px,transparent 1px)',
        backgroundSize: '40px 40px',
      }} />
      {/* Glow blobs */}
      <div style={{ position: 'absolute', top: '20%', left: '15%', width: 400, height: 400, background: 'radial-gradient(circle, rgba(0,212,170,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '20%', right: '15%', width: 300, height: 300, background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <div style={{ width: '100%', maxWidth: 420, position: 'relative', zIndex: 1 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <svg width="52" height="52" viewBox="0 0 52 52" style={{ margin: '0 auto 12px' }}>
            <polygon points="26,3 47,15 47,37 26,49 5,37 5,15" fill="none" stroke="#00D4AA" strokeWidth="1.5"/>
            <polygon points="26,9 41,18 41,34 26,43 11,34 11,18" fill="rgba(0,212,170,0.08)"/>
            <text x="26" y="32" textAnchor="middle" fill="#00D4AA" fontSize="14" fontWeight="800" fontFamily="Inter">RA</text>
          </svg>
          <h1 style={{ color: '#F1F5F9', fontWeight: 800, fontSize: 26, letterSpacing: '-0.03em', margin: 0 }}>ReflectAI</h1>
          <p style={{ color: '#00D4AA', fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', marginTop: 4 }}>NHAI Retroreflectivity Platform</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 10 }}>
            {['IRC:67-2012', 'IRC:35-2015', 'YOLOv8'].map(tag => (
              <span key={tag} style={{ padding: '2px 8px', borderRadius: 99, background: 'rgba(0,212,170,0.08)', border: '1px solid rgba(0,212,170,0.2)', color: '#00D4AA', fontSize: 10, fontWeight: 600 }}>{tag}</span>
            ))}
          </div>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: 28 }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Email Address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="input" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required className="input" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary" style={{ justifyContent: 'center', marginTop: 4 }}>
              {loading ? (
                <><svg className="animate-spin" width="14" height="14" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.3"/><path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Authenticating…</>
              ) : 'Access Platform →'}
            </button>
          </form>

          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Demo Credentials</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { label: 'Admin', email: 'admin@reflectai.in', pass: 'ReflectAI@2024' },
                { label: 'Viewer', email: 'viewer@reflectai.in', pass: 'Viewer@2024' },
              ].map(c => (
                <button key={c.label} type="button"
                  onClick={() => { setEmail(c.email); setPassword(c.pass) }}
                  style={{
                    padding: '8px 10px', borderRadius: 8, background: 'var(--surface)',
                    border: '1px solid var(--border)', cursor: 'pointer', textAlign: 'left',
                    transition: 'border-color 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = '#00D4AA44'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                >
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#00D4AA' }}>{c.label}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
