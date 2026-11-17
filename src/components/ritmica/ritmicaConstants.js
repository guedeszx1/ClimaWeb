export const WIND_SECTORS = [
  { code: 'N', label: 'Norte (N)', deg: 0, color: '#DC2626' },
  { code: 'NE', label: 'Nordeste (NE)', deg: 45, color: '#F59E0B' },
  { code: 'E', label: 'Leste (E)', deg: 90, color: '#EAB308' },
  { code: 'SE', label: 'Sudeste (SE)', deg: 135, color: '#84CC16' },
  { code: 'S', label: 'Sul (S)', deg: 180, color: '#10B981' },
  { code: 'SO', label: 'Sudoeste (SO)', deg: 225, color: '#06B6D4' },
  { code: 'O', label: 'Oeste (O)', deg: 270, color: '#2563EB' },
  { code: 'NO', label: 'Noroeste (NO)', deg: 315, color: '#7C3AED' }
]

export const WIND_CALM_COLOR = '#94A3B8'
export const WIND_CALM_LABEL = 'Calmo (<0,5 m/s)'

export const WIND_SECTOR_COLOR_MAP = Object.fromEntries([
  ...WIND_SECTORS.map((s) => [s.code, s.color]),
  ['C', WIND_CALM_COLOR]
])

export function getWindSectorColor(sector, isDark = false) {
  if (sector && WIND_SECTOR_COLOR_MAP[sector]) {
    return WIND_SECTOR_COLOR_MAP[sector]
  }
  return isDark ? '#2A323D' : '#E5E7EB'
}

export const PANELS_CONFIG = [
  { id: 'temp', label: 'Temperatura do ar', unit: '°C', weight: 1.55, defaultOn: true },
  { id: 'press', label: 'Pressão atmosférica', unit: 'hPa', weight: 1.0, defaultOn: true },
  { id: 'ur', label: 'Umidade relativa', unit: '%', weight: 1.0, defaultOn: true },
  { id: 'prec', label: 'Precipitação', unit: 'mm', weight: 1.05, defaultOn: true },
  { id: 'rad', label: 'Radiação global*', unit: 'MJ/m²', weight: 1.05, defaultOn: true },
  { id: 'vel', label: 'Velocidade do vento', unit: 'm/s', weight: 0.9, defaultOn: true },
  { id: 'dir', label: 'Direção do vento', unit: 'setor', weight: 0.36, defaultOn: true },
  { id: 'massa', label: 'Sistema atmosférico', unit: 'massa', weight: 0.36, defaultOn: true }
]

export const MONTH_NAMES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
]

export const MONTH_SHORT_PT = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'
]

export const SEASON_PRESETS = [
  { id: 'verao', label: 'Verão (Jan–Mar)' },
  { id: 'outono', label: 'Outono (Abr–Jun)' },
  { id: 'inverno', label: 'Inverno (Jul–Set)' },
  { id: 'primavera', label: 'Primavera (Out–Dez)' }
]

export function getRangeForPreset(year, presetType, presetValue) {
  const y = Number(year)
  if (!y || Number.isNaN(y)) return { startDate: '', endDate: '' }

  if (presetType === 'ano') {
    return { startDate: `${y}-01-01`, endDate: `${y}-12-31` }
  }

  if (presetType === 'estacao') {
    switch (presetValue) {
      case 'verao':
        return { startDate: `${y}-01-01`, endDate: `${y}-03-20` }
      case 'outono':
        return { startDate: `${y}-03-21`, endDate: `${y}-06-20` }
      case 'inverno':
        return { startDate: `${y}-06-21`, endDate: `${y}-09-22` }
      case 'primavera':
        return { startDate: `${y}-09-23`, endDate: `${y}-12-21` }
      default:
        return { startDate: `${y}-01-01`, endDate: `${y}-12-31` }
    }
  }

  if (presetType === 'mes') {
    const m = Number(presetValue)
    if (m >= 1 && m <= 12) {
      const mm = String(m).padStart(2, '0')
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate()
      return {
        startDate: `${y}-${mm}-01`,
        endDate: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`
      }
    }
  }

  return { startDate: `${y}-01-01`, endDate: `${y}-12-31` }
}

export function daysBetweenUtc(startDate, endDate) {
  if (!startDate || !endDate) return 0
  const s = Date.parse(`${startDate}T00:00:00Z`)
  const e = Date.parse(`${endDate}T00:00:00Z`)
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0
  return Math.round((e - s) / 86400000) + 1
}

export function formatDateBr(dateStr) {
  if (!dateStr || dateStr.length < 10) return dateStr || '—'
  const [y, m, d] = dateStr.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

export function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  }
}

export function buildStarWedgePath(cx, cy, rOuter, rInner, centerDeg) {
  const pTip = polarToCartesian(cx, cy, rOuter, centerDeg)
  const pLeft = polarToCartesian(cx, cy, rInner, centerDeg - 22.5)
  const pRight = polarToCartesian(cx, cy, rInner, centerDeg + 22.5)
  return `M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${pLeft.x.toFixed(1)} ${pLeft.y.toFixed(1)} L ${pTip.x.toFixed(1)} ${pTip.y.toFixed(1)} L ${pRight.x.toFixed(1)} ${pRight.y.toFixed(1)} Z`
}

export function buildCompassRoseSvgMarkup(cx, cy, radius, textColor = '#1B2430') {
  const rInner = radius * 0.28
  const rLabel = radius + 14

  const wedges = WIND_SECTORS.map((sec) => {
    const rOuter = sec.deg % 90 === 0 ? radius : radius * 0.84
    const d = buildStarWedgePath(cx, cy, rOuter, rInner, sec.deg)
    const lp = polarToCartesian(cx, cy, rLabel, sec.deg)
    return `<path d="${d}" fill="${sec.color}" stroke="#0F1C2E" stroke-width="0.9" />
      <text x="${lp.x.toFixed(1)}" y="${(lp.y + 4).toFixed(1)}" text-anchor="middle" font-family="Geist Variable, sans-serif" font-size="12" font-weight="700" fill="${textColor}">${sec.code}</text>`
  }).join('')

  return `<circle cx="${cx}" cy="${cy}" r="${(radius * 0.88).toFixed(1)}" fill="none" stroke="${textColor}" stroke-width="0.7" stroke-opacity="0.35" />
    ${wedges}
    <circle cx="${cx}" cy="${cy}" r="${(radius * 0.14).toFixed(1)}" fill="${WIND_CALM_COLOR}" stroke="#0F1C2E" stroke-width="0.8" />`
}
