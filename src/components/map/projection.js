export const DEFAULT_PHI0 = -14

/**
 * Computes equirectangular projection with latitude correction cos(phi0)
 * centered inside a box of width `width` and proportional height `height`.
 */
export function createEquirectangularProjection(
  geoJson,
  { width = 600, height, phi0 = DEFAULT_PHI0, padding = 16 } = {}
) {
  if (!geoJson?.features?.length) return null

  let minLng = Infinity
  let maxLng = -Infinity
  let minLat = Infinity
  let maxLat = -Infinity

  const scanRing = (ring) => {
    for (let i = 0; i < ring.length; i++) {
      const [lng, lat] = ring[i]
      if (lng < minLng) minLng = lng
      if (lng > maxLng) maxLng = lng
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
    }
  }

  for (let i = 0; i < geoJson.features.length; i++) {
    const g = geoJson.features[i]?.geometry
    if (!g) continue
    if (g.type === 'Polygon') {
      g.coordinates.forEach(scanRing)
    } else if (g.type === 'MultiPolygon') {
      g.coordinates.forEach((poly) => poly.forEach(scanRing))
    }
  }

  if (!Number.isFinite(minLng) || !Number.isFinite(minLat)) return null

  const cosPhi0 = Math.cos((phi0 * Math.PI) / 180)
  const dx = Math.max(1e-6, (maxLng - minLng) * cosPhi0)
  const dy = Math.max(1e-6, maxLat - minLat)
  const aspectRatio = dx / dy
  const pad = Math.max(0, padding)
  const resolvedHeight =
    typeof height === 'number' && height > 0
      ? height
      : Math.round((width - 2 * pad) / aspectRatio + 2 * pad)

  const innerW = Math.max(1, width - 2 * pad)
  const innerH = Math.max(1, resolvedHeight - 2 * pad)
  const k0 = Math.min(innerW / dx, innerH / dy)
  const offsetX = pad + (innerW - dx * k0) / 2
  const offsetY = pad + (innerH - dy * k0) / 2

  const project = (lng, lat) => ({
    x: offsetX + (lng - minLng) * cosPhi0 * k0,
    y: offsetY + (maxLat - lat) * k0
  })

  const unproject = (x, y) => ({
    lng: minLng + (x - offsetX) / (cosPhi0 * k0),
    lat: maxLat - (y - offsetY) / k0
  })

  return {
    width,
    height: resolvedHeight,
    phi0,
    cosPhi0,
    dx,
    dy,
    aspectRatio,
    k0,
    bounds: { minLng, maxLng, minLat, maxLat },
    project,
    unproject
  }
}

export function geometryToSvgPath(geometry, project) {
  if (!geometry || !project) return ''

  const polyToPath = (poly) =>
    poly
      .map((ring) => {
        if (!ring?.length) return ''
        const pts = ring.map(([lng, lat]) => {
          const p = project(lng, lat)
          return `${p.x.toFixed(2)},${p.y.toFixed(2)}`
        })
        return `M ${pts.join(' L ')} Z`
      })
      .join(' ')

  if (geometry.type === 'Polygon') return polyToPath(geometry.coordinates)
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.map(polyToPath).join(' ')
  return ''
}

/**
 * Fullscreen dialog map size:
 * S = min(Wvp - 2*g, (Hvp - hBar - 2*g) * (dx/dy)), W = S, H = S * (dy/dx)
 */
export function computeFullscreenMapSize(viewportW, viewportH, toolbarH, aspectRatioDxOverDy, gutter = 16) {
  const ratio = aspectRatioDxOverDy > 0 ? aspectRatioDxOverDy : 1
  const availW = Math.max(200, viewportW - 2 * gutter)
  const availH = Math.max(160, viewportH - toolbarH - 2 * gutter)
  const s = Math.max(200, Math.min(availW, availH * ratio))
  return {
    width: Math.round(s),
    height: Math.round(s / ratio)
  }
}

/**
 * Grid clustering: larger cell (c = 44px) for k < 2, 28px for 2 <= k < 3, off for k >= 3.
 * Selected and compare stations are never clustered.
 */
export function clusterStations(projectedStations, { k = 1, cellPx, selectedCod = '', compareCod = '' } = {}) {
  if (!Array.isArray(projectedStations) || projectedStations.length === 0) {
    return { clusters: [], singles: [] }
  }

  if (k >= 3) {
    return { clusters: [], singles: projectedStations }
  }

  const effectiveCellPx = typeof cellPx === 'number' ? cellPx : k < 2 ? 44 : 28
  const cellSize = effectiveCellPx / Math.max(1, k)
  const singles = []
  const buckets = new Map()

  for (let i = 0; i < projectedStations.length; i++) {
    const item = projectedStations[i]
    if (item.cod === selectedCod || item.cod === compareCod) {
      singles.push(item)
      continue
    }
    const gx = Math.floor(item.x / cellSize)
    const gy = Math.floor(item.y / cellSize)
    const key = `${gx}:${gy}`
    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = []
      buckets.set(key, bucket)
    }
    bucket.push(item)
  }

  const clusters = []
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.length === 1) {
      singles.push(bucket[0])
    } else {
      let sx = 0
      let sy = 0
      for (let i = 0; i < bucket.length; i++) {
        sx += bucket[i].x
        sy += bucket[i].y
      }
      clusters.push({
        id: `cl-${key}`,
        x: sx / bucket.length,
        y: sy / bucket.length,
        count: bucket.length,
        stations: bucket
      })
    }
  }

  return { clusters, singles }
}
