/**
 * Pure SVG line chart — zero external dependencies.
 * Replaces recharts for the RL trend chart on AssetDetailPage.
 */
export default function RLChart({ data, threshold }) {
  if (!data || data.length < 2) return null

  const W = 560, H = 220, PAD = { top: 16, right: 16, bottom: 36, left: 52 }
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom

  const values = data.map((d) => d.rl)
  const allVals = [...values, threshold]
  const minV = Math.min(...allVals) * 0.85
  const maxV = Math.max(...allVals) * 1.1

  const xScale = (i) => (i / (data.length - 1)) * innerW
  const yScale = (v) => innerH - ((v - minV) / (maxV - minV)) * innerH

  // Build polyline points
  const points = data.map((d, i) => `${xScale(i)},${yScale(d.rl)}`).join(' ')
  const threshY = yScale(threshold)

  // Y axis ticks
  const yTicks = 5
  const yTickVals = Array.from({ length: yTicks }, (_, i) =>
    minV + ((maxV - minV) * i) / (yTicks - 1)
  )

  // X axis labels — show first, middle, last
  const xLabels = [0, Math.floor((data.length - 1) / 2), data.length - 1]

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        style={{ minWidth: 300 }}
        aria-label="RL Value trend chart"
      >
        <g transform={`translate(${PAD.left},${PAD.top})`}>
          {/* Grid lines */}
          {yTickVals.map((v, i) => (
            <line
              key={i}
              x1={0} y1={yScale(v)}
              x2={innerW} y2={yScale(v)}
              stroke="currentColor" strokeOpacity={0.1} strokeWidth={1}
            />
          ))}

          {/* IRC threshold reference line */}
          <line
            x1={0} y1={threshY} x2={innerW} y2={threshY}
            stroke="#ef4444" strokeWidth={1.5} strokeDasharray="6 3"
          />
          <text x={innerW - 2} y={threshY - 4} fill="#ef4444" fontSize={10} textAnchor="end">
            IRC Min {threshold.toFixed(0)}
          </text>

          {/* Data line */}
          <polyline
            points={points}
            fill="none"
            stroke="#3b82f6"
            strokeWidth={2}
            strokeLinejoin="round"
          />

          {/* Data dots + tooltips */}
          {data.map((d, i) => (
            <g key={i}>
              <circle
                cx={xScale(i)} cy={yScale(d.rl)}
                r={4} fill="#3b82f6" stroke="white" strokeWidth={1.5}
              />
              <title>{`${d.date}: ${d.rl.toFixed(1)} mcd/lx/m²`}</title>
            </g>
          ))}

          {/* Y axis */}
          <line x1={0} y1={0} x2={0} y2={innerH} stroke="currentColor" strokeOpacity={0.2} />
          {yTickVals.map((v, i) => (
            <text key={i} x={-6} y={yScale(v) + 4} fill="currentColor" fontSize={10} textAnchor="end" opacity={0.6}>
              {Math.round(v)}
            </text>
          ))}
          <text
            x={-innerH / 2} y={-38}
            transform="rotate(-90)"
            fill="currentColor" fontSize={10} textAnchor="middle" opacity={0.6}
          >
            mcd/lx/m²
          </text>

          {/* X axis */}
          <line x1={0} y1={innerH} x2={innerW} y2={innerH} stroke="currentColor" strokeOpacity={0.2} />
          {xLabels.map((i) => (
            <text
              key={i}
              x={xScale(i)} y={innerH + 16}
              fill="currentColor" fontSize={10} textAnchor="middle" opacity={0.6}
            >
              {data[i].date}
            </text>
          ))}
        </g>
      </svg>
    </div>
  )
}
