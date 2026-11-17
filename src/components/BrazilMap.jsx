import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Map, Download, AlertTriangle, RefreshCw } from 'lucide-react'
import { GLOSSARIO } from '../constants/glossario'
import { useExportMetadata } from '../context/useExportMetadata'
import { exportPublicationPng } from '../utils/exportHelpers'
import StationGlyph from './synoptic/StationGlyph'

// Collision-free offsets in 500x500 SVG space so 64px glyphs never overlap
const GLYPH_OFFSETS = {
  Norte: { dx: -8, dy: -8 },
  Nordeste: { dx: 18, dy: -22 },
  Centro: { dx: -16, dy: 6 },
  Litoral: { dx: 34, dy: 14 },
  Sul: { dx: -6, dy: 18 }
}

const BrazilMap = forwardRef(function BrazilMap(
  { regionMassMap = {}, regionGlyphs = null, title = '', embedded = false },
  ref
) {
  const containerRef = useRef(null)
  const meta = useExportMetadata()
  const [tooltip, setTooltip] = useState({ show: false, x: 0, y: 0, region: '', mass: '' })
  const [geoData, setGeoData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [geoError, setGeoError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetch('/mapa_brasil_regioes.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data) => {
        if (!cancelled) {
          setGeoData(data)
          setGeoError('')
          setIsLoading(false)
        }
      })
      .catch((err) => {
        console.error('Erro ao carregar GeoJSON:', err)
        if (!cancelled) {
          setGeoError('Não foi possível carregar o mapa regional.')
          setIsLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [retryCount])

  const handleRetryGeo = () => {
    setIsLoading(true)
    setGeoError('')
    setRetryCount((c) => c + 1)
  }

  const getRegionColor = (region) => {
    const mass = regionMassMap[region]
    if (mass && GLOSSARIO[mass]) {
      return GLOSSARIO[mass].cor
    }
    return '#9AA0A6'
  }

  const getRegionMass = (region) => regionMassMap[region] || 'Não Informada'

  const handleMouseMove = (e, region) => {
    const mass = getRegionMass(region)
    setTooltip({
      show: true,
      x: e.pageX - 120,
      y: e.pageY - 130,
      region,
      mass
    })
  }

  const handleMouseLeave = () => {
    setTooltip((prev) => ({ ...prev, show: false }))
  }

  const exportAsPng = async () => {
    if (!containerRef.current) return
    const element = containerRef.current.querySelector('.map-export-target')
    if (!element) return

    const massesInMap = Array.from(new Set(Object.values(regionMassMap).filter(Boolean)))
    await exportPublicationPng({
      section: meta.section,
      description: title ? `mapa_${title}` : 'mapa_regional',
      title: title ? `Distribuição Geográfica — ${title}` : 'Distribuição Geográfica Regional',
      period: meta.periodLabel,
      n: meta.n,
      filtersSummary: meta.filtersSummary,
      usesInmet: Boolean(regionGlyphs),
      massesPresent: massesInMap.length > 0 ? massesInMap : Object.keys(GLOSSARIO),
      hasGlyphs: Boolean(regionGlyphs && Object.keys(regionGlyphs).length > 0),
      domNode: element,
      width: 900
    })
  }

  useImperativeHandle(ref, () => ({
    exportPng: exportAsPng
  }))

  const projectedPaths = useMemo(() => {
    if (!geoData || !geoData.features) return []

    let minLng = Infinity, maxLng = -Infinity
    let minLat = Infinity, maxLat = -Infinity

    geoData.features.forEach((feature) => {
      const geom = feature.geometry
      if (!geom) return
      const processRing = (ring) => {
        ring.forEach(([lng, lat]) => {
          if (lng < minLng) minLng = lng
          if (lng > maxLng) maxLng = lng
          if (lat < minLat) minLat = lat
          if (lat > maxLat) maxLat = lat
        })
      }
      if (geom.type === 'Polygon') {
        geom.coordinates.forEach(processRing)
      } else if (geom.type === 'MultiPolygon') {
        geom.coordinates.forEach((poly) => poly.forEach(processRing))
      }
    })

    const width = 500
    const height = 500
    const lngDiff = maxLng - minLng
    const latDiff = maxLat - minLat
    const mapAspectRatio = lngDiff / latDiff
    const svgAspectRatio = width / height

    let scale, offsetX = 0, offsetY = 0
    if (mapAspectRatio > svgAspectRatio) {
      scale = width / lngDiff
      offsetY = (height - latDiff * scale) / 2
    } else {
      scale = height / latDiff
      offsetX = (width - lngDiff * scale) / 2
    }

    const projectXY = ([lng, lat]) => [
      offsetX + (lng - minLng) * scale,
      height - (offsetY + (lat - minLat) * scale)
    ]

    const getPathData = (geometry) => {
      if (!geometry) return ''
      const processPolygon = (poly) =>
        poly.map((ring) => {
          if (ring.length === 0) return ''
          const points = ring.map((pt) => {
            const [x, y] = projectXY(pt)
            return `${x.toFixed(2)},${y.toFixed(2)}`
          })
          return `M ${points.join(' L ')} Z`
        }).join(' ')

      if (geometry.type === 'Polygon') return processPolygon(geometry.coordinates)
      if (geometry.type === 'MultiPolygon') return geometry.coordinates.map(processPolygon).join(' ')
      return ''
    }

    return geoData.features.map((feature, idx) => {
      const region_key = feature.properties?.region_key || 'Não Informada'
      const d = getPathData(feature.geometry)

      let rMinX = Infinity, rMaxX = -Infinity, rMinY = Infinity, rMaxY = -Infinity
      const updateBox = (pt) => {
        const [x, y] = projectXY(pt)
        if (x < rMinX) rMinX = x
        if (x > rMaxX) rMaxX = x
        if (y < rMinY) rMinY = y
        if (y > rMaxY) rMaxY = y
      }
      if (feature.geometry?.type === 'Polygon') {
        feature.geometry.coordinates.forEach((ring) => ring.forEach(updateBox))
      } else if (feature.geometry?.type === 'MultiPolygon') {
        feature.geometry.coordinates.forEach((poly) => poly.forEach((ring) => ring.forEach(updateBox)))
      }

      const cx = Number.isFinite(rMinX) ? (rMinX + rMaxX) / 2 : 250
      const cy = Number.isFinite(rMinY) ? (rMinY + rMaxY) / 2 : 250
      const off = GLYPH_OFFSETS[region_key] || { dx: 0, dy: 0 }
      const gx = cx + off.dx
      const gy = cy + off.dy

      return {
        id: feature.properties?.fid || idx,
        region_key,
        d,
        cx,
        cy,
        gx,
        gy,
        moved: Math.abs(off.dx) > 10 || Math.abs(off.dy) > 10,
        gxPct: (gx / width) * 100,
        gyPct: (gy / height) * 100
      }
    })
  }, [geoData])

  const tooltipDetails = GLOSSARIO[tooltip.mass] || GLOSSARIO['Não Informada']

  return (
    <div
      ref={containerRef}
      className={embedded ? undefined : 'cw-surface'}
      style={{
        padding: embedded ? '4px 0' : '20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative'
      }}
    >
      {!embedded && (
        <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h4 style={{ fontSize: '1.05rem', color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Map size={18} /> Distribuição Geográfica {title && `— ${title}`}
          </h4>
          <button onClick={exportAsPng} aria-label="Baixar mapa em PNG" className="btn-secondary" style={{ padding: '4px 10px', fontSize: '0.8125rem' }}>
            <Download size={14} /> Baixar PNG
          </button>
        </div>
      )}

      <div className="map-export-target" style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: embedded ? '4px' : '10px' }}>

        {isLoading ? (
          <div style={{ height: '360px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-muted)' }}>
            Carregando mapa...
          </div>
        ) : geoError ? (
          <div role="alert" style={{ height: '360px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', color: 'var(--ink-muted)', textAlign: 'center' }}>
            <AlertTriangle size={26} color="var(--warm)" />
            <span style={{ fontSize: '0.875rem' }}>{geoError}</span>
            <button type="button" onClick={handleRetryGeo} className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8125rem' }}>
              <RefreshCw size={14} /> Tentar novamente
            </button>
          </div>
        ) : (
          <>
            <div style={{ position: 'relative', width: '100%', maxWidth: '420px' }}>
              <svg viewBox="0 0 500 500" style={{ width: '100%', display: 'block' }}>
                {projectedPaths.map((path) => (
                  <path
                    key={path.id}
                    className="br-region"
                    d={path.d}
                    fill={getRegionColor(path.region_key)}
                    stroke="var(--sheet)"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                    onMouseMove={(e) => handleMouseMove(e, path.region_key)}
                    onMouseLeave={handleMouseLeave}
                  />
                ))}

                {/* Leader lines for offset station glyphs */}
                {regionGlyphs && projectedPaths.map((path) => {
                  if (!regionGlyphs[path.region_key] || !path.moved) return null
                  return (
                    <line
                      key={`leader-${path.id}`}
                      x1={path.cx}
                      y1={path.cy}
                      x2={path.gx}
                      y2={path.gy}
                      stroke="var(--ink-muted)"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                      className="cw-map-glyph-overlay"
                    />
                  )
                })}

                {/* Clean minimal North arrow */}
                <g transform="translate(456, 46)" style={{ pointerEvents: 'none' }}>
                  <line x1="0" y1="12" x2="0" y2="-10" stroke="var(--ink-muted)" strokeWidth="1.4" />
                  <polygon points="0,-13 -3.5,-5 3.5,-5" fill="var(--ink-muted)" />
                  <text x="0" y="-17" textAnchor="middle" fontSize="10" fill="var(--ink-muted)" fontWeight="600" fontFamily="var(--font-sans)">N</text>
                </g>

                {/* Graphic Scale */}
                <g transform="translate(36, 456)" style={{ pointerEvents: 'none' }}>
                  <rect x="0" y="0" width="58" height="4" fill="var(--ink)" stroke="var(--ink)" strokeWidth="0.5" />
                  <rect x="58" y="0" width="58" height="4" fill="none" stroke="var(--ink)" strokeWidth="0.5" />
                  <line x1="0" y1="0" x2="0" y2="7" stroke="var(--ink)" strokeWidth="1" />
                  <line x1="58" y1="0" x2="58" y2="7" stroke="var(--ink)" strokeWidth="1" />
                  <line x1="116" y1="0" x2="116" y2="7" stroke="var(--ink)" strokeWidth="1" />
                  <text x="0" y="17" fontSize="8.5" fill="var(--ink-muted)" textAnchor="middle" fontFamily="var(--font-mono)">0</text>
                  <text x="58" y="17" fontSize="8.5" fill="var(--ink-muted)" textAnchor="middle" fontFamily="var(--font-mono)">500</text>
                  <text x="116" y="17" fontSize="8.5" fill="var(--ink-muted)" textAnchor="middle" fontFamily="var(--font-mono)">1000 km</text>
                </g>
              </svg>

              {/* Desktop circle+barb only overlay */}
              {regionGlyphs && projectedPaths.map((path) => {
                const g = regionGlyphs[path.region_key]
                if (!g) return null
                return (
                  <div
                    key={`glyph-${path.id}`}
                    className="cw-map-glyph-overlay"
                    style={{
                      position: 'absolute',
                      left: `${path.gxPct}%`,
                      top: `${path.gyPct}%`,
                      transform: 'translate(-50%, -50%)',
                      zIndex: 5
                    }}
                  >
                    <StationGlyph
                      size={48}
                      showValues={false}
                      label={path.region_key}
                      mass={g.mass}
                      windDirDeg={g.windDirDeg}
                      windSpeedMs={g.windSpeedMs}
                      tempC={g.tempC}
                      pressureHpa={g.pressureHpa}
                      humidityPct={g.humidityPct}
                      precipMm={g.precipMm}
                    />
                  </div>
                )
              })}
            </div>

            {/* Full 96px glyphs with >=12px Geist Mono values under the map */}
            {regionGlyphs && (
              <div className="cw-map-glyph-grid">
                {projectedPaths.map((path) => {
                  const g = regionGlyphs[path.region_key]
                  if (!g) return null
                  return (
                    <div key={`full-glyph-${path.id}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                      <StationGlyph
                        size={96}
                        showValues={true}
                        label={path.region_key}
                        mass={g.mass}
                        windDirDeg={g.windDirDeg}
                        windSpeedMs={g.windSpeedMs}
                        tempC={g.tempC}
                        pressureHpa={g.pressureHpa}
                        humidityPct={g.humidityPct}
                        precipMm={g.precipMm}
                      />
                      <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--ink)' }}>{path.region_key}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}

        {/* Legend with explicit unit (região/regiões) */}
        <div className="no-export" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center', marginTop: '16px', fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
          {Object.entries(GLOSSARIO).map(([key, info]) => {
            const count = Object.values(regionMassMap).filter((v) => v === key).length
            return (
              <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '6px', opacity: count > 0 ? 1 : 0.6 }}>
                <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', backgroundColor: info.cor }} />
                <span>
                  {key}
                  {count > 0 && ` (${count} ${count === 1 ? 'região' : 'regiões'})`}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {tooltip.show && (
        <div
          className="custom-tooltip"
          style={{
            position: 'absolute',
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`,
            zIndex: 1000,
            borderLeft: `3px solid ${tooltipDetails.cor}`,
            minWidth: '210px',
            pointerEvents: 'none'
          }}
        >
          <div className="tooltip-title">{tooltip.region}</div>
          <div style={{ fontWeight: 600, marginBottom: '4px' }}>
            {tooltip.mass} ({tooltipDetails.nome})
          </div>
          <div style={{ color: 'var(--ink-muted)', fontSize: '0.8125rem' }}>
            {tooltipDetails.carac}
          </div>
        </div>
      )}
    </div>
  )
})

export default BrazilMap
