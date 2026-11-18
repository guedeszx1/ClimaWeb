import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Maximize2, Minus, Plus, RotateCcw, X } from 'lucide-react'
import {
  getDomainLabel,
  getDomainShortLabel,
  resolveRegionKeyFromProps
} from '../../domain/climaticDomains'
import { fmtInt, fmtNum } from '../../utils/format'
import {
  clusterStations,
  createEquirectangularProjection,
  geometryToSvgPath
} from './projection'
import { useMapZoom } from './useMapZoom'

// Dedicated cartographic palette for Mendonca macrotypes (distinct from Okabe-Ito air mass colors)
const MACROTYPE_MAP_PALETTE = {
  Norte: '#4ADE80',
  Nordeste: '#FBBF24',
  Litoral: '#2DD4BF',
  Centro: '#FB7185',
  Sul: '#A78BFA'
}

const DOMAIN_LEGEND_KEYS = ['Norte', 'Nordeste', 'Litoral', 'Centro', 'Sul']

function getRingCenter(geometry, project) {
  if (!geometry || !project) return null
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity

  const scanRing = (ring) => {
    for (let i = 0; i < ring.length; i++) {
      const p = project(ring[i][0], ring[i][1])
      if (p.x < minX) minX = p.x
      if (p.x > maxX) maxX = p.x
      if (p.y < minY) minY = p.y
      if (p.y > maxY) maxY = p.y
    }
  }

  if (geometry.type === 'Polygon') geometry.coordinates.forEach(scanRing)
  else if (geometry.type === 'MultiPolygon') geometry.coordinates.forEach((p) => p.forEach(scanRing))

  if (!Number.isFinite(minX)) return null
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 }
}

function InteractiveMapSurface({
  geoData,
  subtypesGeo,
  inlineProjection,
  stations,
  selectedCod,
  compareCod,
  onSelectStation,
  showSubtypes,
  onToggleSubtypes,
  onOpenFullscreen,
  onCloseFullscreen,
  isFullscreen = false
}) {
  const svgRef = useRef(null)
  const canvasBoxRef = useRef(null)
  const [boxSize, setBoxSize] = useState({ w: 0, h: 0 })
  const [hoverStation, setHoverStation] = useState(null)
  const pointerDownPosRef = useRef(null)
  const draggedRef = useRef(false)

  useEffect(() => {
    const el = canvasBoxRef.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const update = () => {
      const rect = el.getBoundingClientRect()
      setBoxSize({ w: Math.round(rect.width), h: Math.round(rect.height) })
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [isFullscreen])

  const projection = useMemo(() => {
    if (isFullscreen && boxSize.w > 40 && boxSize.h > 40) {
      return createEquirectangularProjection(geoData, {
        width: boxSize.w,
        height: boxSize.h,
        padding: 16
      }) || inlineProjection
    }
    return inlineProjection
  }, [isFullscreen, boxSize.w, boxSize.h, geoData, inlineProjection])

  const macroFeatures = useMemo(() => {
    if (!geoData?.features || !projection) return []
    return geoData.features.map((f, idx) => ({
      id: f.properties?.macrotipo_id || f.properties?.region_key || f.properties?.Regiao || idx,
      regionKey: resolveRegionKeyFromProps(f.properties),
      d: geometryToSvgPath(f.geometry, projection.project)
    }))
  }, [geoData, projection])

  const subtypeFeatures = useMemo(() => {
    if (!subtypesGeo?.features || !projection) return []
    return subtypesGeo.features.map((f, idx) => ({
      id: f.properties?.subtipo || idx,
      subtipo: f.properties?.subtipo || '',
      d: geometryToSvgPath(f.geometry, projection.project),
      center: getRingCenter(f.geometry, projection.project)
    }))
  }, [subtypesGeo, projection])

  const {
    transform,
    zoomIn,
    zoomOut,
    resetZoom,
    zoomToPoint,
    handlers
  } = useMapZoom({
    width: projection.width,
    height: projection.height,
    svgRef
  })

  useEffect(() => {
    if (!isFullscreen) return undefined
    window.addEventListener('keydown', handlers.onKeyDown)
    return () => window.removeEventListener('keydown', handlers.onKeyDown)
  }, [isFullscreen, handlers.onKeyDown])

  const projectedStations = useMemo(() => {
    const out = []
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i]
      if (typeof st.lat !== 'number' || typeof st.lon !== 'number') continue
      const pt = projection.project(st.lon, st.lat)
      out.push({ ...st, x: pt.x, y: pt.y })
    }
    return out
  }, [stations, projection])

  const { clusters, singles } = useMemo(
    () =>
      clusterStations(projectedStations, {
        k: transform.k,
        selectedCod,
        compareCod
      }),
    [projectedStations, transform.k, selectedCod, compareCod]
  )

  const handlePointerDown = (e) => {
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY }
    draggedRef.current = false
    canvasBoxRef.current?.focus?.({ preventScroll: true })
    handlers.onPointerDown(e)
  }

  const handlePointerMove = (e) => {
    if (pointerDownPosRef.current) {
      const dist = Math.hypot(
        e.clientX - pointerDownPosRef.current.x,
        e.clientY - pointerDownPosRef.current.y
      )
      if (dist > 5) draggedRef.current = true
    }
    handlers.onPointerMove(e)
  }

  const handlePointerUp = (e) => {
    pointerDownPosRef.current = null
    handlers.onPointerUp(e)
  }

  const k = transform.k
  // Fixed screen radius r_screen in [4, 7] px -> r_svg = r_screen / k
  const rNormal = 4 / k
  const rCompare = 5.5 / k
  const rSelected = 6 / k
  const rCluster = 7.5 / k
  const fontSizeSvg = 10 / k
  const clusterFontSvg = 7.5 / k

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        width: '100%',
        height: isFullscreen ? '100%' : 'auto',
        minHeight: 0
      }}
    >
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '6px',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={zoomIn}
            aria-label="Aumentar zoom"
            title="Aumentar zoom (+)"
            className="btn-secondary"
            style={{ padding: '4px 8px', minHeight: '30px', fontSize: '0.8125rem' }}
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            onClick={zoomOut}
            aria-label="Diminuir zoom"
            title="Diminuir zoom (−)"
            className="btn-secondary"
            style={{ padding: '4px 8px', minHeight: '30px', fontSize: '0.8125rem' }}
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            onClick={resetZoom}
            aria-label="Brasil inteiro"
            title="Brasil inteiro (0)"
            className="btn-secondary"
            style={{ padding: '4px 8px', minHeight: '30px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            <RotateCcw size={12} /> Brasil inteiro
          </button>
          <span
            className="tabular-nums"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              color: 'var(--ink-muted)',
              padding: '0 4px'
            }}
          >
            {k.toFixed(1)}×
          </span>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          {subtypeFeatures.length > 0 && (
            <button
              type="button"
              aria-pressed={showSubtypes}
              onClick={onToggleSubtypes}
              className="btn-secondary"
              style={{
                padding: '4px 8px',
                minHeight: '30px',
                fontSize: '0.75rem',
                borderColor: showSubtypes ? 'var(--accent)' : undefined,
                color: showSubtypes ? 'var(--accent)' : undefined
              }}
            >
              Subtipos
            </button>
          )}
          {!isFullscreen && onOpenFullscreen && (
            <button
              type="button"
              onClick={onOpenFullscreen}
              className="btn-secondary"
              style={{ padding: '4px 8px', minHeight: '30px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Maximize2 size={12} /> Ampliar mapa
            </button>
          )}
          {isFullscreen && onCloseFullscreen && (
            <button
              type="button"
              onClick={onCloseFullscreen}
              aria-label="Fechar mapa ampliado"
              className="btn-secondary"
              style={{ padding: '4px 10px', minHeight: '32px', fontSize: '0.8125rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <X size={14} /> Fechar (Esc)
            </button>
          )}
        </div>
      </div>

      {/* SVG Canvas */}
      <div
        ref={canvasBoxRef}
        tabIndex={0}
        onKeyDown={isFullscreen ? undefined : handlers.onKeyDown}
        aria-label="Mapa interativo de estações INMET. Use +, -, setas e 0 para navegar."
        style={{
          position: 'relative',
          width: '100%',
          flex: isFullscreen ? '1 1 auto' : '0 0 auto',
          minHeight: isFullscreen ? 0 : undefined,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid var(--rule)',
          borderRadius: 'var(--radius)',
          background: 'var(--sheet)',
          overflow: 'hidden',
          touchAction: 'none',
          outline: 'none'
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${projection.width} ${projection.height}`}
          preserveAspectRatio="xMidYMid meet"
          style={{
            width: '100%',
            height: isFullscreen ? '100%' : 'auto',
            aspectRatio: isFullscreen ? undefined : `${projection.width} / ${projection.height}`,
            display: 'block',
            cursor: k > 1 ? 'grab' : 'default',
            userSelect: 'none'
          }}
          role="img"
          aria-label="Mapa de estações INMET por domínios climáticos de Mendonça (2007)"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={handlers.onDoubleClick}
        >
          <g transform={`translate(${transform.tx.toFixed(2)}, ${transform.ty.toFixed(2)}) scale(${k.toFixed(4)})`}>
            {/* Macrotypes fill */}
            {macroFeatures.map((f) => (
              <path
                key={f.id}
                d={f.d}
                fill={MACROTYPE_MAP_PALETTE[f.regionKey] || 'var(--field-fill)'}
                fillOpacity={0.38}
                stroke="var(--rule-strong)"
                strokeWidth={1.1}
                vectorEffect="non-scaling-stroke"
              >
                <title>{getDomainLabel(f.regionKey)}</title>
              </path>
            ))}

            {/* Subtypes outlines + labels */}
            {showSubtypes &&
              subtypeFeatures.map((sf) => (
                <g key={sf.id}>
                  <path
                    d={sf.d}
                    fill="none"
                    stroke="var(--ink)"
                    strokeWidth={0.85}
                    strokeDasharray="3 2"
                    strokeOpacity={0.55}
                    vectorEffect="non-scaling-stroke"
                  />
                  {sf.center && sf.subtipo && (
                    <text
                      x={sf.center.x}
                      y={sf.center.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={fontSizeSvg * 0.9}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink)"
                      style={{ pointerEvents: 'none' }}
                    >
                      {sf.subtipo}
                    </text>
                  )}
                </g>
              ))}

            {/* Clusters (when k < 3) */}
            {clusters.map((cl) => (
              <g
                key={cl.id}
                style={{ cursor: 'pointer' }}
                onClick={(e) => {
                  e.stopPropagation()
                  if (draggedRef.current) return
                  zoomToPoint(cl.x, cl.y, Math.max(3.2, k * 2.2))
                }}
              >
                <circle
                  cx={cl.x}
                  cy={cl.y}
                  r={rCluster}
                  fill="var(--ink)"
                  fillOpacity={0.85}
                  stroke="var(--sheet)"
                  strokeWidth={1.2}
                  vectorEffect="non-scaling-stroke"
                >
                  <title>{`${cl.count} estações — clique para ampliar`}</title>
                </circle>
                <text
                  x={cl.x}
                  y={cl.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={clusterFontSvg}
                  fontWeight={600}
                  fontFamily="var(--font-mono)"
                  fill="var(--sheet)"
                  style={{ pointerEvents: 'none' }}
                >
                  {cl.count}
                </text>
              </g>
            ))}

            {/* Single stations */}
            {singles.map((st) => {
              const isSelected = st.cod === selectedCod
              const isCompare = st.cod === compareCod
              const r = isSelected ? rSelected : isCompare ? rCompare : rNormal
              const fill = isSelected
                ? 'var(--accent)'
                : isCompare
                  ? '#F59E0B'
                  : 'var(--ink)'
              const showLabel = k >= 4 || ((isSelected || isCompare) && (k >= 1.8 || isFullscreen))
              const domainText = st.outsidePolygons
                ? 'Fora dos polígonos'
                : getDomainShortLabel(st.macrotipo || st.regiao)

              return (
                <g
                  key={st.cod}
                  style={{ cursor: 'pointer' }}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (draggedRef.current) return
                    onSelectStation(st.cod)
                  }}
                  onMouseEnter={() => setHoverStation(st)}
                  onMouseLeave={() => setHoverStation((prev) => (prev?.cod === st.cod ? null : prev))}
                >
                  <circle
                    cx={st.x}
                    cy={st.y}
                    r={r}
                    fill={fill}
                    fillOpacity={isSelected || isCompare ? 1 : 0.88}
                    stroke="var(--sheet)"
                    strokeWidth={isSelected || isCompare ? 1.8 : 1}
                    vectorEffect="non-scaling-stroke"
                  >
                    <title>
                      {`${st.cod} · ${st.nome} (${st.uf}) — ${domainText}${st.subtipo ? ` [${st.subtipo}]` : ''}`}
                    </title>
                  </circle>
                  {showLabel && (
                    <text
                      x={st.x + r * 1.35}
                      y={st.y}
                      dominantBaseline="central"
                      fontSize={fontSizeSvg}
                      fontWeight={isSelected || isCompare ? 700 : 500}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink)"
                      stroke="var(--sheet)"
                      strokeWidth={2.5 / k}
                      paintOrder="stroke"
                      style={{ pointerEvents: 'none' }}
                    >
                      {k >= 6 ? `${st.cod} ${st.nome}` : st.cod}
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        </svg>
      </div>

      {/* Domain Legend */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '6px 12px',
          alignItems: 'center',
          fontSize: '0.75rem',
          color: 'var(--ink-muted)',
          flexShrink: 0
        }}
      >
        {DOMAIN_LEGEND_KEYS.map((key) => (
          <span key={key} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '2px',
                background: MACROTYPE_MAP_PALETTE[key],
                opacity: 0.78,
                border: '1px solid var(--rule-strong)',
                display: 'inline-block'
              }}
            />
            <span>{getDomainShortLabel(key)}</span>
          </span>
        ))}
      </div>

      {/* Hover / status readout */}
      <div
        className="tabular-nums"
        style={{
          fontSize: '0.8125rem',
          color: 'var(--ink-muted)',
          minHeight: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          flexShrink: 0
        }}
      >
        <span>
          {hoverStation ? (
            <>
              <strong style={{ color: 'var(--ink)' }}>{hoverStation.cod} · {hoverStation.nome} ({hoverStation.uf})</strong>
              {' — '}
              {hoverStation.outsidePolygons
                ? 'Fora dos polígonos'
                : getDomainShortLabel(hoverStation.macrotipo || hoverStation.regiao)}
              {hoverStation.subtipo ? ` [${hoverStation.subtipo}]` : ''}
              {hoverStation.alt !== null ? ` · ${fmtInt(hoverStation.alt)} m` : ''}
            </>
          ) : (
            `Clique em um ponto ou grupo (${fmtInt(stations.length)} visíveis)`
          )}
        </span>
        {isFullscreen && hoverStation && hoverStation.lat !== null && hoverStation.lon !== null && (
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
            {fmtNum(hoverStation.lat, 2)}°, {fmtNum(hoverStation.lon, 2)}°
          </span>
        )}
      </div>
    </div>
  )
}

export default function GeoMap({
  geoData,
  subtypesGeo,
  stations = [],
  selectedCod = '',
  compareCod = '',
  onSelectStation
}) {
  const [showSubtypes, setShowSubtypes] = useState(false)
  const [fullscreenOpen, setFullscreenOpen] = useState(false)
  const dialogRef = useRef(null)
  const returnFocusRef = useRef(null)

  const inlineProjection = useMemo(
    () => createEquirectangularProjection(geoData, { width: 600, padding: 16 }),
    [geoData]
  )

  const openFullscreen = useCallback(() => {
    returnFocusRef.current = document.activeElement
    setFullscreenOpen(true)
  }, [])

  const closeFullscreen = useCallback(() => {
    setFullscreenOpen(false)
    requestAnimationFrame(() => {
      returnFocusRef.current?.focus?.()
    })
  }, [])

  useEffect(() => {
    if (!fullscreenOpen) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const dialogEl = dialogRef.current
    const focusables = dialogEl?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    if (focusables?.length) focusables[0].focus()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeFullscreen()
        return
      }
      if (e.key === 'Tab' && dialogEl) {
        const els = Array.from(
          dialogEl.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        ).filter((el) => !el.disabled)
        if (!els.length) return
        const first = els[0]
        const last = els[els.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [fullscreenOpen, closeFullscreen])

  if (!inlineProjection) {
    return (
      <div style={{ padding: '40px 8px', fontSize: '0.8125rem', color: 'var(--ink-muted)', textAlign: 'center' }}>
        Carregando mapa...
      </div>
    )
  }

  return (
    <div style={{ width: 'clamp(240px, 100%, 440px)', margin: '0 auto' }}>
      <InteractiveMapSurface
        geoData={geoData}
        subtypesGeo={subtypesGeo}
        inlineProjection={inlineProjection}
        stations={stations}
        selectedCod={selectedCod}
        compareCod={compareCod}
        onSelectStation={onSelectStation}
        showSubtypes={showSubtypes}
        onToggleSubtypes={() => setShowSubtypes((v) => !v)}
        onOpenFullscreen={openFullscreen}
        isFullscreen={false}
      />

      {fullscreenOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mapa ampliado de estações INMET"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              background: 'rgba(7, 11, 18, 0.86)',
              backdropFilter: 'blur(6px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px'
            }}
          >
            <div
              className="cw-surface"
              style={{
                background: 'var(--sheet)',
                border: '1px solid var(--rule-strong)',
                borderRadius: 'var(--radius-panel)',
                padding: '14px 16px',
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 24px 64px rgba(0, 0, 0, 0.5)'
              }}
            >
              <InteractiveMapSurface
                geoData={geoData}
                subtypesGeo={subtypesGeo}
                inlineProjection={inlineProjection}
                stations={stations}
                selectedCod={selectedCod}
                compareCod={compareCod}
                onSelectStation={onSelectStation}
                showSubtypes={showSubtypes}
                onToggleSubtypes={() => setShowSubtypes((v) => !v)}
                onCloseFullscreen={closeFullscreen}
                isFullscreen={true}
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
