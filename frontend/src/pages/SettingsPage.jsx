import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { listUsers, updateUser, deleteUser } from '../api'
import { useAuth } from '../context/AuthContext'
import { SkeletonTable } from '../components/Skeleton'
import { fmt } from '../utils/fmt'

const IRC_THRESHOLDS = [
  { type:'Traffic Sign (Gantry)',   standard:'IRC:67-2012 Cl.8.3', threshold:70,  unit:'mcd/lx/m²', sheeting:'Type III' },
  { type:'Traffic Sign (Shoulder)', standard:'IRC:67-2012 Cl.8.3', threshold:50,  unit:'mcd/lx/m²', sheeting:'Type II' },
  { type:'Lane Line',               standard:'IRC:35-2015 Cl.6.2', threshold:100, unit:'mcd/lx/m²', sheeting:'White marking' },
  { type:'Arrow Marking',           standard:'IRC:35-2015 Cl.6.2', threshold:100, unit:'mcd/lx/m²', sheeting:'Directional' },
  { type:'Zebra Crossing',          standard:'IRC:35-2015 Cl.6.4', threshold:150, unit:'mcd/lx/m²', sheeting:'Pedestrian' },
  { type:'Road Stud',               standard:'IRC:35-2015 Cl.9.1', threshold:300, unit:'mcd/lx/m²', sheeting:'Retroreflective' },
  { type:'Delineator',              standard:'IRC:35-2015 Cl.7.3', threshold:200, unit:'mcd/lx/m²', sheeting:'Post-mounted' },
]

export default function SettingsPage() {
  const { user } = useAuth()
  const [users, setUsers] = useState(null)
  const [darkMode, setDarkMode] = useState(document.documentElement.classList.contains('dark'))

  const load = async () => {
    if (user?.role === 'admin') {
      const res = await listUsers()
      setUsers(res.data.data)
    }
  }
  useEffect(() => { load() }, [user])

  const toggleDark = () => { document.documentElement.classList.toggle('dark'); setDarkMode(d => !d) }

  const Section = ({ title, children }) => (
    <div className="card" style={{ marginBottom: 20, overflow: 'hidden' }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'rgba(0,0,0,0.2)' }}>
        <div style={{ fontWeight: 700, fontSize: 14, color: '#E2E8F0' }}>{title}</div>
      </div>
      <div style={{ padding: 20 }}>{children}</div>
    </div>
  )

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }} className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Platform configuration and user management</p>
        </div>
      </div>

      {/* Appearance */}
      <Section title="Appearance">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'var(--surface)', borderRadius: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: '#1E2D45', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{darkMode ? '🌙' : '☀️'}</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#E2E8F0' }}>Dark Mode</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{darkMode ? 'Dark theme active' : 'Light theme active'}</div>
            </div>
          </div>
          <button onClick={toggleDark} style={{
            position: 'relative', width: 44, height: 24, borderRadius: 99, border: 'none', cursor: 'pointer',
            background: darkMode ? '#00D4AA' : '#1E2D45', transition: 'background 0.2s',
          }}>
            <span style={{ position: 'absolute', top: 3, left: darkMode ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: 'white', transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.3)' }} />
          </button>
        </div>
      </Section>

      {/* IRC Thresholds */}
      <Section title="IRC Compliance Thresholds">
        <div style={{ marginBottom: 12, fontSize: 12, color: 'var(--text-muted)' }}>
          Reference values from IRC:67-2012 (signs) and IRC:35-2015 (markings). Observation angle: 0.33°, Entrance angle: -4°.
        </div>
        <table className="ra-table">
          <thead>
            <tr>
              {['Asset Type','IRC Standard','Min RL (mcd/lx/m²)','Sheeting Type','Warning at'].map(h => <th key={h}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {IRC_THRESHOLDS.map(row => (
              <tr key={row.type}>
                <td style={{ fontWeight: 600, color: '#E2E8F0' }}>{row.type}</td>
                <td><span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#00D4AA', background: 'rgba(0,212,170,0.08)', padding: '2px 6px', borderRadius: 4 }}>{row.standard}</span></td>
                <td><span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#F59E0B', fontSize: 14 }}>{row.threshold}</span></td>
                <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{row.sheeting}</td>
                <td><span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#EF4444' }}>&lt; {(row.threshold * 0.8).toFixed(0)} mcd</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      {/* User management */}
      {user?.role === 'admin' && (
        <Section title="User Management">
          <table className="ra-table">
            <thead>
              <tr>{['User','Role','Status','Joined','Actions'].map(h => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {users === null ? (
                <tr><td colSpan={5} style={{ padding: 16 }}><SkeletonTable rows={3} cols={5} /></td></tr>
              ) : users.map(u => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#00D4AA,#3B82F6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0A0F1E', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>
                        {u.email[0].toUpperCase()}
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#E2E8F0' }}>{u.email}</span>
                    </div>
                  </td>
                  <td>
                    <select value={u.role} onChange={e => { updateUser(u.id,{role:e.target.value}); toast.success('Role updated'); load() }}
                      disabled={u.id===user.id} className="input" style={{ width:'auto', fontSize:12, padding:'4px 8px' }}>
                      <option value="admin">Admin</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  </td>
                  <td>
                    <span style={{ display:'inline-flex', alignItems:'center', gap:5, fontSize:11, fontWeight:600, color: u.is_active?'#10B981':'#EF4444' }}>
                      <span style={{ width:5, height:5, borderRadius:'50%', background: u.is_active?'#10B981':'#EF4444', display:'inline-block' }}/>
                      {u.is_active?'Active':'Inactive'}
                    </span>
                  </td>
                  <td style={{ fontFamily:'JetBrains Mono, monospace', fontSize:11, color:'var(--text-muted)' }}>{fmt(u.created_at,'dd MMM yyyy')}</td>
                  <td>
                    {u.id !== user.id && (
                      <div style={{ display:'flex', gap:8 }}>
                        <button onClick={() => { updateUser(u.id,{is_active:!u.is_active}); toast.success(`User ${u.is_active?'deactivated':'activated'}`); load() }}
                          style={{ fontSize:11, color:'#00D4AA', background:'none', border:'none', cursor:'pointer', fontWeight:600 }}>
                          {u.is_active?'Deactivate':'Activate'}
                        </button>
                        <button onClick={() => { if(confirm('Delete?')) { deleteUser(u.id); toast.success('Deleted'); load() } }}
                          style={{ fontSize:11, color:'#EF4444', background:'none', border:'none', cursor:'pointer', fontWeight:600 }}>
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}

      {/* About */}
      <Section title="About ReflectAI">
        <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:16 }}>
          <svg width="44" height="44" viewBox="0 0 44 44">
            <polygon points="22,3 39,13 39,31 22,41 5,31 5,13" fill="none" stroke="#00D4AA" strokeWidth="1.5"/>
            <polygon points="22,8 34,15 34,29 22,36 10,29 10,15" fill="rgba(0,212,170,0.08)"/>
            <text x="22" y="27" textAnchor="middle" fill="#00D4AA" fontSize="11" fontWeight="800" fontFamily="Inter">RA</text>
          </svg>
          <div>
            <div style={{ fontWeight:800, fontSize:16, color:'#F1F5F9' }}>ReflectAI v1.0.0</div>
            <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>AI-Powered Road Asset Retroreflectivity Assessment Platform</div>
          </div>
        </div>
        <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
          {['NHAI Platform','IRC:67-2012','IRC:35-2015','YOLOv8n Detection','Physics-based RL Model','CLAHE Pre-processing','FastAPI Backend','React + Vite Frontend'].map(tag => (
            <span key={tag} style={{ padding:'3px 10px', borderRadius:99, background:'var(--surface)', border:'1px solid var(--border)', fontSize:11, color:'var(--text-muted)', fontWeight:500 }}>{tag}</span>
          ))}
        </div>
      </Section>
    </div>
  )
}
