/**
 * Tiny date formatting utility — no external dependencies.
 * Replaces date-fns/format for the patterns used in this app.
 */
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export function fmt(dateInput, pattern) {
  if (!dateInput) return '—'
  const d = new Date(dateInput)
  if (isNaN(d)) return '—'

  const dd   = String(d.getDate()).padStart(2, '0')
  const MMM  = MONTHS[d.getMonth()]
  const yyyy = d.getFullYear()
  const yy   = String(yyyy).slice(-2)
  const HH   = String(d.getHours()).padStart(2, '0')
  const mm   = String(d.getMinutes()).padStart(2, '0')

  return pattern
    .replace('dd MMM yyyy HH:mm', `${dd} ${MMM} ${yyyy} ${HH}:${mm}`)
    .replace('dd MMM yyyy',       `${dd} ${MMM} ${yyyy}`)
    .replace('dd MMM yy HH:mm',   `${dd} ${MMM} ${yy} ${HH}:${mm}`)
    .replace('dd MMM yy',         `${dd} ${MMM} ${yy}`)
    .replace('yyyy-MM-dd',        `${yyyy}-${String(d.getMonth()+1).padStart(2,'0')}-${dd}`)
}
