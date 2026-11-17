export default function KpiCard({
  label,
  value,
  deltaText,
  deltaVariant = 'neutral',
  borderLeftColor,
  valueColor,
  valueFontSize
}) {
  return (
    <div
      className="glass-card metric-card"
      style={borderLeftColor ? { borderLeftColor } : undefined}
    >
      <div>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {label}
        </span>
        <div
          className="metric-val"
          style={{
            ...(valueColor ? { color: valueColor } : {}),
            ...(valueFontSize ? { fontSize: valueFontSize } : {})
          }}
        >
          {value}
        </div>
      </div>
      <div className={`metric-delta ${deltaVariant}`}>{deltaText}</div>
    </div>
  )
}
