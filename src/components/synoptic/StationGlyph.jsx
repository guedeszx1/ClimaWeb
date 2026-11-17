import { useEffect, useId, useRef, useState } from 'react'
import { GLOSSARIO, normalizeMass } from '../../constants/glossario'
import { getMassHex } from '../../constants/themeTokens'
import { fmtNum } from '../../utils/format'

const CARDINAL_16 = [
  'N', 'NNE', 'NE', 'ENE',
  'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW',
  'W', 'WNW', 'NW', 'NNW'
]

function degToCardinal(deg) {
  if (typeof deg !== 'number' || Number.isNaN(deg)) return null
  const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16
  return CARDINAL_16[idx]
}

function buildFeathers(speedMs) {
  if (typeof speedMs !== 'number' || Number.isNaN(speedMs) || speedMs < 0.5) {
    return { calm: true, items: [] }
  }
  const rounded = Math.round(speedMs / 2.5) * 2.5
  let rem = Math.max(2.5, rounded)
  const items = []
  while (rem >= 25 && items.length < 4) {
    items.push('pennant')
    rem -= 25
  }
  while (rem >= 5 && items.length < 6) {
    items.push('full')
    rem -= 5
  }
  if (rem >= 2.5 && items.length < 6) {
    items.push('half')
  }
  return { calm: false, items }
}

export function WindBarbMini({ windDirDeg, windSpeedMs, size = 20 }) {
  const hasDir = typeof windDirDeg === 'number' && !Number.isNaN(windDirDeg)
  if (!hasDir) return null
  const { calm, items } = buildFeathers(windSpeedMs ?? 5)
  const dirLabel = degToCardinal(windDirDeg)

  return (
    <svg
      width={size}
      height={size}
      viewBox="-14 -14 28 28"
      aria-label={`Vento de ${dirLabel || `${Math.round(windDirDeg)}°`}`}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      <circle cx="0" cy="0" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      {calm ? (
        <circle cx="0" cy="0" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.1" />
      ) : (
        <g transform={`rotate(${windDirDeg})`}>
          <line x1="0" y1="-2.2" x2="0" y2="-12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          {items.map((kind, idx) => {
            const y = -12 + idx * 2.3
            if (kind === 'pennant') {
              return <polygon key={idx} points={`0,${y} 4.5,${y + 1.1} 0,${y + 2.2}`} fill="currentColor" />
            }
            const len = kind === 'full' ? 4.5 : 2.6
            return (
              <line
                key={idx}
                x1="0"
                y1={y}
                x2={len}
                y2={y - 1.2}
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            )
          })}
        </g>
      )}
    </svg>
  )
}

export default function StationGlyph({
  label,
  date,
  mass,
  windDirDeg,
  windSpeedMs,
  tempC,
  pressureHpa,
  humidityPct,
  precipMm,
  size = 64,
  showValues = true,
  interactive = true
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const popoverId = useId()

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const normMass = mass ? normalizeMass(mass) : null
  const circleFill = normMass ? getMassHex(normMass) : 'var(--sheet)'
  const hasDir = typeof windDirDeg === 'number' && !Number.isNaN(windDirDeg)
  const { calm, items } = buildFeathers(windSpeedMs)
  const cardinal = degToCardinal(windDirDeg)

  const tempStr = typeof tempC === 'number' && !Number.isNaN(tempC) ? fmtNum(tempC, 1) : null
  const presStr = typeof pressureHpa === 'number' && !Number.isNaN(pressureHpa) ? Math.round(pressureHpa).toString() : null
  const humStr = typeof humidityPct === 'number' && !Number.isNaN(humidityPct) ? `${Math.round(humidityPct)}%` : null
  const precStr = typeof precipMm === 'number' && !Number.isNaN(precipMm) ? fmtNum(precipMm, 1) : null

  const parts = []
  if (label || date) parts.push([label, date].filter(Boolean).join(', '))
  if (normMass) parts.push(normMass)
  if (hasDir) {
    const velPart = typeof windSpeedMs === 'number' && !Number.isNaN(windSpeedMs)
      ? ` a ${fmtNum(windSpeedMs, 1)} m/s`
      : ''
    parts.push(`vento de ${cardinal || `${Math.round(windDirDeg)}°`}${velPart}`)
  } else if (calm && typeof windSpeedMs === 'number') {
    parts.push('vento calmo')
  }
  if (tempStr) parts.push(`${tempStr} °C`)
  if (presStr) parts.push(`${presStr} hPa`)
  if (humStr) parts.push(`UR ${humStr}`)
  if (precStr) parts.push(`${precStr} mm`)

  const accessibleName = parts.join('; ') || 'Modelo de estação sinótica'

  const haloTextStyle = {
    paintOrder: 'stroke',
    stroke: 'var(--sheet)',
    strokeWidth: 4,
    strokeLinejoin: 'round'
  }

  const glyphSvg = (
    <svg
      width={showValues ? Math.round(size * 1.3) : size}
      height={size}
      viewBox={showValues ? '-68 -52 136 104' : '-36 -36 72 72'}
      aria-hidden={interactive ? 'true' : undefined}
      aria-label={interactive ? undefined : accessibleName}
      style={{ display: 'block', overflow: 'visible' }}
    >
      {/* Wind barb: Southern Hemisphere WMO (feathers on left side looking downwind = +x when shaft points -y) */}
      {hasDir && !calm && (
        <g transform={`rotate(${windDirDeg})`}>
          {/* Paper-coloured halo behind barb */}
          <line x1="0" y1="-9" x2="0" y2="-27" stroke="var(--sheet)" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="0" y1="-9" x2="0" y2="-27" stroke="var(--ink)" strokeWidth="1.9" strokeLinecap="round" />
          {items.map((kind, idx) => {
            const y = -27 + idx * 3.8
            if (kind === 'pennant') {
              return <polygon key={idx} points={`0,${y} 9.5,${y + 2} 0,${y + 4}`} fill="var(--ink)" stroke="var(--sheet)" strokeWidth="1" />
            }
            const len = kind === 'full' ? 9.5 : 5.5
            return (
              <g key={idx}>
                <line x1="0" y1={y} x2={len} y2={y - 2.4} stroke="var(--sheet)" strokeWidth="3.8" strokeLinecap="round" />
                <line x1="0" y1={y} x2={len} y2={y - 2.4} stroke="var(--ink)" strokeWidth="1.7" strokeLinecap="round" />
              </g>
            )
          })}
        </g>
      )}

      {/* Calm double ring */}
      {calm && typeof windSpeedMs === 'number' && (
        <circle cx="0" cy="0" r="13.5" fill="none" stroke="var(--ink)" strokeWidth="1.6" />
      )}

      {/* Station centre circle */}
      <circle cx="0" cy="0" r="9" fill={circleFill} stroke="var(--ink)" strokeWidth="1.9" />

      {/* Temperature (upper left) >= 12px */}
      {showValues && tempStr && (
        <text
          x="-30"
          y="-28"
          textAnchor="end"
          fontSize="13.5"
          fontFamily="var(--font-mono)"
          fontWeight="600"
          fill="var(--ink)"
          style={haloTextStyle}
        >
          {tempStr}
        </text>
      )}

      {/* Pressure (upper right) */}
      {showValues && presStr && (
        <text
          x="30"
          y="-28"
          textAnchor="start"
          fontSize="13.5"
          fontFamily="var(--font-mono)"
          fontWeight="600"
          fill="var(--ink)"
          style={haloTextStyle}
        >
          {presStr}
        </text>
      )}

      {/* Humidity (lower left) */}
      {showValues && humStr && (
        <text
          x="-30"
          y="36"
          textAnchor="end"
          fontSize="13.5"
          fontFamily="var(--font-mono)"
          fontWeight="500"
          fill="var(--ink-muted)"
          style={haloTextStyle}
        >
          {humStr}
        </text>
      )}

      {/* Precipitation (lower right) */}
      {showValues && precStr && (
        <text
          x="30"
          y="36"
          textAnchor="start"
          fontSize="13.5"
          fontFamily="var(--font-mono)"
          fontWeight="600"
          fill="var(--accent)"
          style={haloTextStyle}
        >
          {precStr}
        </text>
      )}
    </svg>
  )

  if (!interactive) return glyphSvg

  return (
    <span
      ref={wrapRef}
      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
      onMouseEnter={() => {
        if (window.matchMedia?.('(hover: hover)').matches) setOpen(true)
      }}
      onMouseLeave={() => {
        if (window.matchMedia?.('(hover: hover)').matches) setOpen(false)
      }}
    >
      <button
        type="button"
        aria-label={accessibleName}
        aria-expanded={open}
        aria-controls={popoverId}
        onClick={() => setOpen((o) => !o)}
        style={{
          background: 'transparent',
          border: 'none',
          padding: '2px',
          cursor: 'pointer',
          borderRadius: '6px'
        }}
      >
        {glyphSvg}
      </button>

      {open && (
        <div
          id={popoverId}
          role="tooltip"
          style={{
            position: 'absolute',
            bottom: 'calc(100% + 6px)',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 70,
            minWidth: '200px',
            maxWidth: 'calc(100vw - 32px)',
            background: 'var(--sheet)',
            border: '1px solid var(--rule-strong)',
            borderRadius: '6px',
            padding: '10px 12px',
            boxShadow: '0 4px 16px rgba(15, 28, 46, 0.12)',
            fontSize: '0.8125rem',
            color: 'var(--ink)',
            textAlign: 'left'
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: '4px' }}>
            {[label, date].filter(Boolean).join(' · ') || 'Estação sinótica'}
          </div>
          {normMass && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: circleFill, display: 'inline-block' }} />
              <span>{normMass} ({GLOSSARIO[normMass]?.nome})</span>
            </div>
          )}
          <div className="tabular-nums" style={{ display: 'flex', flexDirection: 'column', gap: '2px', color: 'var(--ink-muted)' }}>
            {hasDir && (
              <span>Vento: {cardinal || `${Math.round(windDirDeg)}°`}{typeof windSpeedMs === 'number' ? ` · ${fmtNum(windSpeedMs, 1)} m/s` : ''}</span>
            )}
            {tempStr && <span>Temperatura: {tempStr} °C</span>}
            {presStr && <span>Pressão: {presStr} hPa</span>}
            {humStr && <span>Umidade: {humStr}</span>}
            {precStr && <span>Precipitação: {precStr} mm</span>}
          </div>
        </div>
      )}
    </span>
  )
}
