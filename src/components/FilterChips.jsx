export default function FilterChips({
  label,
  options = [],
  selected = [],
  onToggle,
  getChipColors,
  formatOptionLabel,
  maxHeight
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <span style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', fontWeight: 500 }}>
        {label}
      </span>
      <div
        role="group"
        aria-label={label}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '6px',
          ...(maxHeight ? { maxHeight, overflowY: 'auto' } : {})
        }}
      >
        {options.map((opt) => {
          const isActive = selected.includes(opt)
          const customColors = getChipColors ? getChipColors(opt, isActive) : null
          return (
            <button
              key={opt}
              type="button"
              className="cw-chip-btn"
              aria-pressed={isActive}
              onClick={() => onToggle(opt)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 10px',
                fontSize: '0.8125rem',
                borderRadius: '6px',
                border: '1px solid',
                borderColor: customColors?.borderColor ?? (isActive ? 'var(--accent)' : 'var(--rule-strong)'),
                backgroundColor: customColors?.backgroundColor ?? (isActive ? 'var(--accent)' : 'var(--sheet)'),
                color: customColors?.color ?? (isActive ? 'var(--accent-ink)' : 'var(--ink)'),
                cursor: 'pointer',
                fontWeight: isActive ? 500 : 400
              }}
            >
              {customColors?.dotColor && (
                <span
                  aria-hidden="true"
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: customColors.dotColor,
                    display: 'inline-block',
                    flexShrink: 0
                  }}
                />
              )}
              <span>{formatOptionLabel ? formatOptionLabel(opt) : opt}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
