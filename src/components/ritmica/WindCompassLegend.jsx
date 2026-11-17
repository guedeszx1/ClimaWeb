import {
  WIND_SECTORS,
  WIND_CALM_COLOR,
  WIND_CALM_LABEL,
  polarToCartesian,
  buildStarWedgePath
} from './ritmicaConstants'

export default function WindCompassLegend({ compact = false }) {
  const size = compact ? 116 : 138
  const cx = size / 2
  const cy = size / 2
  const radius = compact ? 36 : 44
  const rInner = radius * 0.28
  const rLabel = radius + 12

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label="Rosa dos ventos com 8 setores direcionais"
        style={{ flexShrink: 0 }}
      >
        <circle
          cx={cx}
          cy={cy}
          r={radius * 0.88}
          fill="none"
          stroke="var(--ink-muted)"
          strokeWidth="0.75"
          strokeOpacity="0.45"
        />
        {WIND_SECTORS.map((sec) => {
          const rOuter = sec.deg % 90 === 0 ? radius : radius * 0.84
          const d = buildStarWedgePath(cx, cy, rOuter, rInner, sec.deg)
          const lp = polarToCartesian(cx, cy, rLabel, sec.deg)
          return (
            <g key={sec.code}>
              <path d={d} fill={sec.color} stroke="var(--ink)" strokeWidth="0.65" />
              <text
                x={lp.x}
                y={lp.y + 3.5}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="var(--ink)"
              >
                {sec.code}
              </text>
            </g>
          )
        })}
        <circle cx={cx} cy={cy} r={radius * 0.14} fill={WIND_CALM_COLOR} stroke="var(--ink)" strokeWidth="0.7" />
      </svg>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, auto)', gap: '4px 10px', fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
        {WIND_SECTORS.map((sec) => (
          <div key={sec.code} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: sec.color, display: 'inline-block', border: '1px solid rgba(0,0,0,0.18)' }} />
            <span><strong style={{ color: 'var(--ink)' }}>{sec.code}</strong></span>
          </div>
        ))}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', gridColumn: 'span 2' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: WIND_CALM_COLOR, display: 'inline-block', border: '1px solid rgba(0,0,0,0.18)' }} />
          <span><strong style={{ color: 'var(--ink)' }}>C</strong> {WIND_CALM_LABEL}</span>
        </div>
      </div>
    </div>
  )
}
