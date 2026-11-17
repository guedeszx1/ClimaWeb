import { GLOSSARIO, normalizeMass } from '../constants/glossario'

export default function MassBadge({ mass, bold = false }) {
  const norm = normalizeMass(mass)
  const color = GLOSSARIO[norm]?.cor || '#9AA0A6'

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--ink)', fontWeight: bold ? 600 : 500 }}>
      <span
        aria-hidden="true"
        style={{
          width: '10px',
          height: '10px',
          borderRadius: '2px',
          backgroundColor: color,
          display: 'inline-block',
          flexShrink: 0
        }}
      />
      <span>{norm}</span>
    </span>
  )
}
