export default function StatusBadge({ status }) {
  if (!status) return null
  const cls = { PASS: 'badge-pass', WARNING: 'badge-warning', FAIL: 'badge-fail' }[status] || 'badge-pass'
  const dot = { PASS: '#10B981', WARNING: '#F59E0B', FAIL: '#EF4444' }[status]
  return (
    <span className={cls}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: dot, display: 'inline-block', flexShrink: 0 }} />
      {status}
    </span>
  )
}
