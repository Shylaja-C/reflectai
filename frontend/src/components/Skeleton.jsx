export function SkeletonLine({ style }) {
  return <div className="skeleton" style={{ height: 14, borderRadius: 6, ...style }} />
}

export function SkeletonCard({ rows = 4 }) {
  return (
    <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <SkeletonLine style={{ width: '40%', height: 18 }} />
      {Array.from({ length: rows - 1 }).map((_, i) => (
        <SkeletonLine key={i} style={{ width: `${70 + Math.random() * 30}%` }} />
      ))}
    </div>
  )
}

export function SkeletonTable({ rows = 6, cols = 5 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} style={{ display: 'flex', gap: 16 }}>
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="skeleton" style={{ flex: 1, height: 14 }} />
          ))}
        </div>
      ))}
    </div>
  )
}
