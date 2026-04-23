import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

const NAV = [
  { to: '/',            label: 'Live Map',    icon: MapIcon },
  { to: '/upload',      label: 'Upload',      icon: UploadIcon },
  { to: '/jobs',        label: 'Jobs',        icon: JobsIcon },
  { to: '/assets',      label: 'Assets',      icon: AssetIcon },
  { to: '/work-orders', label: 'Work Orders', icon: WOIcon },
  { to: '/settings',    label: 'Settings',    icon: SettingsIcon },
]

function MapIcon()      { return <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg> }
function UploadIcon()   { return <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/></svg> }
function JobsIcon()     { return <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg> }
function AssetIcon()    { return <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg> }
function WOIcon()       { return <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg> }
function SettingsIcon() { return <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg> }

export default function Layout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg)' }}>

      {/* ── Sidebar ── */}
      <aside style={{
        width: 240, flexShrink: 0,
        background: '#080D1A',
        display: 'flex', flexDirection: 'column',
        boxShadow: '4px 0 24px rgba(0,0,0,0.4)',
        position: 'relative', zIndex: 10,
      }}
        className={`${open ? '' : 'hidden md:flex'} flex-col`}
      >
        {/* Animated teal pulse line at top */}
        <div style={{ height: 2, background: 'linear-gradient(90deg, transparent, #00D4AA, transparent)', animation: 'shimmer 2s infinite', backgroundSize: '200% 100%' }} />

        {/* Logo */}
        <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid #0F1929' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Hexagon logo */}
            <svg width="36" height="36" viewBox="0 0 36 36">
              <polygon points="18,2 32,10 32,26 18,34 4,26 4,10" fill="none" stroke="#00D4AA" strokeWidth="1.5"/>
              <polygon points="18,6 28,12 28,24 18,30 8,24 8,12" fill="rgba(0,212,170,0.1)"/>
              <text x="18" y="23" textAnchor="middle" fill="#00D4AA" fontSize="11" fontWeight="800" fontFamily="Inter">RA</text>
            </svg>
            <div>
              <div style={{ color: '#F1F5F9', fontWeight: 800, fontSize: 15, letterSpacing: '-0.02em' }}>ReflectAI</div>
              <div style={{ color: '#00D4AA', fontSize: 9, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase' }}>NHAI Platform</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 10px', overflowY: 'auto' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#334155', letterSpacing: '0.12em', textTransform: 'uppercase', padding: '0 10px 8px' }}>Navigation</div>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'}
              onClick={() => setOpen(false)}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 12px', borderRadius: 8, marginBottom: 2,
                fontSize: 13, fontWeight: isActive ? 600 : 400,
                color: isActive ? '#00D4AA' : '#64748B',
                background: isActive ? 'rgba(0,212,170,0.08)' : 'transparent',
                borderLeft: isActive ? '3px solid #00D4AA' : '3px solid transparent',
                textDecoration: 'none',
                transition: 'all 0.15s',
              })}
            >
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding: '12px 14px', borderTop: '1px solid #0F1929' }}>
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                background: 'linear-gradient(135deg, #00D4AA, #3B82F6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#0A0F1E', fontSize: 12, fontWeight: 800, flexShrink: 0,
              }}>
                {user.email[0].toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#E2E8F0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</div>
                <div style={{ fontSize: 10, color: '#00D4AA', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{user.role}</div>
              </div>
              <button onClick={() => { signOut(); navigate('/login') }}
                title="Sign out"
                style={{ color: '#334155', background: 'none', border: 'none', cursor: 'pointer', padding: 4, borderRadius: 4, transition: 'color 0.15s' }}
                onMouseEnter={e => e.target.style.color = '#EF4444'}
                onMouseLeave={e => e.target.style.color = '#334155'}
              >
                <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
              </button>
            </div>
          ) : (
            <NavLink to="/login" style={{ color: '#64748B', fontSize: 13, textDecoration: 'none' }}>Sign in</NavLink>
          )}
        </div>
      </aside>

      {/* Mobile overlay */}
      {open && <div style={{ position: 'fixed', inset: 0, zIndex: 9, background: 'rgba(0,0,0,0.7)' }} onClick={() => setOpen(false)} />}

      {/* ── Main ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
        {/* Mobile header */}
        <header className="md:hidden" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: '#080D1A', borderBottom: '1px solid #0F1929' }}>
          <button onClick={() => setOpen(true)} style={{ color: '#64748B', background: 'none', border: 'none', cursor: 'pointer' }}>
            <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
          </button>
          <span style={{ color: '#00D4AA', fontWeight: 800, fontSize: 15 }}>ReflectAI</span>
        </header>

        <main style={{ flex: 1, overflow: 'auto' }} className="fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
