export const MENDONCA_CITATION =
  'MENDONÇA, F.; DANNI-OLIVEIRA, I. M. Climatologia: noções básicas e climas do Brasil. São Paulo: Oficina de Textos, 2007, Fig. 6.6, p. 151.'

export const MENDONCA_DATA_NOTE =
  'Os contornos climáticos são uma vetorização aproximada por ClimaWeb/LCGEA; os registros históricos (2021–2025) foram classificados na divisão regional anterior e aguardam reclassificação.'

export const CLIMATIC_DOMAINS = {
  Norte: {
    id: 1,
    regionKey: 'Norte',
    label: '1 Clima equatorial',
    shortLabel: '1 Equatorial'
  },
  Nordeste: {
    id: 2,
    regionKey: 'Nordeste',
    label: '2 Clima tropical equatorial',
    shortLabel: '2 Trop. equatorial'
  },
  Litoral: {
    id: 3,
    regionKey: 'Litoral',
    label: '3 Clima tropical litorâneo do Nordeste oriental',
    shortLabel: '3 Trop. litorâneo'
  },
  Centro: {
    id: 4,
    regionKey: 'Centro',
    label: '4 Clima tropical do Brasil Central (úmido-seco)',
    shortLabel: '4 Trop. Brasil Central'
  },
  Sul: {
    id: 5,
    regionKey: 'Sul',
    label: '5 Clima subtropical úmido',
    shortLabel: '5 Subtropical úmido'
  }
}

export const MACROTYPE_ID_TO_REGION = {
  1: 'Norte',
  2: 'Nordeste',
  3: 'Litoral',
  4: 'Centro',
  5: 'Sul'
}

export const SUBTYPES = {
  '1a': { macrotipoId: 1, descricao: 'sem seca ou superúmido' },
  '1b': { macrotipoId: 1, descricao: 'com subseca — 1 a 2 meses secos' },
  '1c': { macrotipoId: 1, descricao: 'com subseca — 3 meses secos' },
  '2a': { macrotipoId: 2, descricao: 'com 4 a 5 meses secos' },
  '2b': { macrotipoId: 2, descricao: 'com 6 meses secos' },
  '2c': { macrotipoId: 2, descricao: 'com 7 a 8 meses secos' },
  '2d': { macrotipoId: 2, descricao: 'com 9 a 11 meses secos' },
  '3a': { macrotipoId: 3, descricao: 'com 5 a 7 meses secos' },
  '3b': { macrotipoId: 3, descricao: 'com 3 a 5 meses secos' },
  '3c': { macrotipoId: 3, descricao: 'com 1 a 3 meses secos' },
  '4a': { macrotipoId: 4, descricao: 'com 4 a 5 meses secos' },
  '4b': { macrotipoId: 4, descricao: 'com 6 a 8 meses secos' },
  '4c': { macrotipoId: 4, descricao: 'sem seca' },
  '4d': { macrotipoId: 4, descricao: 'com 1 a 3 meses secos' },
  '5a': { macrotipoId: 5, descricao: 'com inverno fresco a frio' },
  '5b': { macrotipoId: 5, descricao: 'com inverno frio' }
}

export function getDomainLabel(regionKey) {
  return CLIMATIC_DOMAINS[regionKey]?.label || regionKey || 'Não Informada'
}

export function getDomainShortLabel(regionKey) {
  return CLIMATIC_DOMAINS[regionKey]?.shortLabel || regionKey || 'Não Informada'
}

export function resolveRegionKeyFromProps(props = {}) {
  if (props.macrotipo_id && MACROTYPE_ID_TO_REGION[props.macrotipo_id]) {
    return MACROTYPE_ID_TO_REGION[props.macrotipo_id]
  }
  const raw = props.region_key || props.Regiao || props.regiao || props.name || ''
  if (raw === 'Região Central') return 'Centro'
  return raw
}

function pointInRing(lng, lat, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0]
    const yi = ring[i][1]
    const xj = ring[j][0]
    const yj = ring[j][1]
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-15) + xi
    if (intersect) inside = !inside
  }
  return inside
}

function pointInPolygonCoords(lng, lat, rings) {
  if (!rings || rings.length === 0) return false
  if (!pointInRing(lng, lat, rings[0])) return false
  for (let i = 1; i < rings.length; i++) {
    if (pointInRing(lng, lat, rings[i])) return false
  }
  return true
}

export function pointInGeometry(lng, lat, geometry) {
  if (!geometry) return false
  if (geometry.type === 'Polygon') {
    return pointInPolygonCoords(lng, lat, geometry.coordinates)
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some((poly) => pointInPolygonCoords(lng, lat, poly))
  }
  return false
}

export function findFeatureAtPoint(lng, lat, geoJson) {
  if (!geoJson?.features || typeof lng !== 'number' || typeof lat !== 'number') return null
  return geoJson.features.find((f) => pointInGeometry(lng, lat, f.geometry)) || null
}
