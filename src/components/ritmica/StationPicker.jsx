import { useEffect, useMemo, useState } from 'react'
import { MapPin, Search } from 'lucide-react'
import StationGlyph from '../synoptic/StationGlyph'
import { fmtInt, fmtNum } from '../../utils/format'

let cachedGeo = null
let inflightGeo = null

function loadBrazilGeo() {
  if (cachedGeo) return Promise.resolve(cachedGeo)
  if (inflightGeo) return inflightGeo
  inflightGeo = fetch('/mapa_brasil_regioes.json')
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.json()
    })
    .then((data) => {
      cachedGeo = data
      return data
    })
    .finally(() => {
      inflightGeo = null
    })
  return inflightGeo
}

const REGIONS = ['Todas', 'Norte', 'Nordeste', 'Centro', 'Litoral', 'Sul']

export default function StationPicker({
  stations = [],
  selectedCod = '',
  compareCod = '',
  onSelectStation,
  label = 'Estação meteorológica'
}) {
  const [search, setSearch] = useState('')
  const [regionFilter, setRegionFilter] = useState('Todas')
  const [geoData, setGeoData] = useState(cachedGeo)
  const [hoverStation, setHoverStation] = useState(null)

  useEffect(() => {
    if (geoData) return
    let cancelled = false
    loadBrazilGeo()
      .then((data) => {
        if (!cancelled) setGeoData(data)
      })
      .catch(() => {
        // mini-map degrades gracefully to list-only if GeoJSON fails
      })
    return () => {
      cancelled = true
    }
  }, [geoData])

  const filteredStations = useMemo(() => {
    const q = search.trim().toLowerCase()
    return stations.filter((st) => {
      if (regionFilter !== 'Todas' && st.regiao !== regionFilter) return false
      if (!q) return true
      return (
        st.cod.toLowerCase().includes(q) ||
        st.nome.toLowerCase().includes(q) ||
        st.uf.toLowerCase().includes(q)
      )
    })
  }, [stations, search, regionFilter])

  const mapProjection = useMemo(() => {
    if (!geoData?.features) return null
    let minLng = Infinity
    let maxLng = -Infinity
    let minLat = Infinity
    let maxLat = -Infinity

    const scanRing = (ring) => {
      ring.forEach(([lng, lat]) => {
        if (lng < minLng) minLng = lng
        if (lng > maxLng) maxLng = lng
        if (lat < minLat) minLat = lat
        if (lat > maxLat) maxLat = lat
      })
    }

    geoData.features.forEach((f) => {
      const g = f.geometry
      if (!g) return
      if (g.type === 'Polygon') g.coordinates.forEach(scanRing)
      else if (g.type === 'MultiPolygon') g.coordinates.forEach((p) => p.forEach(scanRing))
    })

    const width = 500
    const height = 500
    const lngDiff = maxLng - minLng || 1
    const latDiff = maxLat - minLat || 1
    const scale = lngDiff / latDiff > width / height ? width / lngDiff : height / latDiff
    const offsetX = (width - lngDiff * scale) / 2
    const offsetY = (height - latDiff * scale) / 2

    const project = (lng, lat) => ({
      x: offsetX + (lng - minLng) * scale,
      y: height - (offsetY + (lat - minLat) * scale)
    })

    const paths = geoData.features.map((f, idx) => {
      const g = f.geometry
      const polyToPath = (poly) =>
        poly
          .map((ring) => {
            if (!ring.length) return ''
            const pts = ring.map(([lng, lat]) => {
              const p = project(lng, lat)
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
            })
            return `M ${pts.join(' L ')} Z`
          })
          .join(' ')

      let d = ''
      if (g?.type === 'Polygon') d = polyToPath(g.coordinates)
      else if (g?.type === 'MultiPolygon') d = g.coordinates.map(polyToPath).join(' ')
      return {
        id: f.properties?.Regiao || f.properties?.regiao || idx,
        d
      }
    })

    return { paths, project }
  }, [geoData])

  const selectedStation = useMemo(
    () => stations.find((s) => s.cod === selectedCod) || null,
    [stations, selectedCod]
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--ink)' }}>
          {label}{' '}
          <span className="tabular-nums" style={{ fontFamily: 'var(--font-mono)', fontWeight: 400, color: 'var(--ink-muted)', fontSize: '0.8125rem' }}>
            ({fmtInt(filteredStations.length)}/{fmtInt(stations.length)})
          </span>
        </span>
        <div className="cw-segmented" role="group" aria-label="Filtrar estações por macrorregião" style={{ maxWidth: '100%' }}>
          {REGIONS.map((reg) => {
            const active = regionFilter === reg
            return (
              <button
                key={reg}
                type="button"
                aria-pressed={active}
                onClick={() => setRegionFilter(reg)}
                className="cw-segmented-btn"
              >
                {reg}
              </button>
            )
          })}
        </div>
      </div>

      <div className="ritmica-picker-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, código (ex: A002) ou UF..."
              aria-label="Buscar estação meteorológica"
              style={{
                width: '100%',
                padding: '7px 10px 7px 30px',
                borderRadius: 'var(--radius)',
                border: '1px solid var(--rule-strong)',
                background: 'var(--sheet)',
                color: 'var(--ink)',
                fontSize: '0.875rem'
              }}
            />
          </div>

          <select
            value={selectedCod}
            onChange={(e) => onSelectStation(e.target.value)}
            aria-label="Selecionar estação"
            size={6}
            style={{
              width: '100%',
              padding: '4px',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--rule-strong)',
              background: 'var(--sheet)',
              color: 'var(--ink)',
              fontSize: '0.875rem'
            }}
          >
            {filteredStations.length === 0 ? (
              <option value="" disabled>Nenhuma estação encontrada — limpe a busca ou troque a região</option>
            ) : (
              filteredStations.map((st) => (
                <option key={st.cod} value={st.cod} style={{ padding: '4px 6px' }}>
                  {st.cod} · {st.nome} ({st.uf}) — {st.regiao}
                  {st.anos?.length ? ` · ${st.anos.length} anos` : ''}
                </option>
              ))
            )}
          </select>

          {selectedStation && (
            <div
              className="tabular-nums"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '0.8125rem',
                color: 'var(--ink-muted)',
                paddingTop: '10px',
                borderTop: '1px solid var(--rule)'
              }}
            >
              <StationGlyph label={`${selectedStation.nome} (${selectedStation.cod})`} size={64} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--ink)', fontWeight: 600 }}>
                  <MapPin size={13} /> {selectedStation.nome}{' '}
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}>({selectedStation.cod} · {selectedStation.uf})</span>
                </span>
                <span>Região: <strong style={{ color: 'var(--ink)' }}>{selectedStation.regiao}</strong></span>
                {selectedStation.alt !== null && (
                  <span>
                    Alt: <strong style={{ color: 'var(--ink)', fontFamily: 'var(--font-mono)' }}>{fmtInt(selectedStation.alt)} m</strong>
                  </span>
                )}
                {selectedStation.lat !== null && selectedStation.lon !== null && (
                  <span>
                    Coord: <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--ink)' }}>{fmtNum(selectedStation.lat, 2)}°, {fmtNum(selectedStation.lon, 2)}°</span>
                  </span>
                )}
                {selectedStation.ini && selectedStation.fim && (
                  <span>
                    Série: <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--ink)' }}>{selectedStation.ini} → {selectedStation.fim}</span>
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            position: 'relative',
            padding: '4px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
          }}
        >
          {mapProjection ? (
            <svg
              viewBox="0 0 500 500"
              style={{ width: '100%', maxWidth: '196px', height: 'auto', display: 'block' }}
              role="img"
              aria-label="Mapa de estações INMET"
            >
              {mapProjection.paths.map((p) => (
                <path
                  key={p.id}
                  d={p.d}
                  fill="var(--sheet)"
                  stroke="var(--rule-strong)"
                  strokeWidth="2"
                />
              ))}
              {filteredStations.map((st) => {
                if (st.lat === null || st.lon === null) return null
                const pt = mapProjection.project(st.lon, st.lat)
                const isSelected = st.cod === selectedCod
                const isCompare = st.cod === compareCod
                return (
                  <circle
                    key={st.cod}
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 10 : isCompare ? 8 : 4.5}
                    fill={isSelected ? 'var(--accent)' : isCompare ? '#D97706' : 'var(--ink-muted)'}
                    fillOpacity={isSelected || isCompare ? 1 : 0.7}
                    stroke={isSelected || isCompare ? 'var(--sheet)' : 'none'}
                    strokeWidth={isSelected || isCompare ? 2.5 : 0}
                    style={{ cursor: 'pointer' }}
                    onClick={() => onSelectStation(st.cod)}
                    onMouseEnter={() => setHoverStation(st)}
                    onMouseLeave={() => setHoverStation(null)}
                  >
                    <title>{`${st.cod} · ${st.nome} (${st.uf})`}</title>
                  </circle>
                )
              })}
            </svg>
          ) : (
            <div style={{ padding: '40px 8px', fontSize: '0.8125rem', color: 'var(--ink-muted)', textAlign: 'center' }}>
              Carregando mapa...
            </div>
          )}
          <div style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', minHeight: '18px', textAlign: 'center', marginTop: '4px' }}>
            {hoverStation
              ? `${hoverStation.cod} · ${hoverStation.nome} (${hoverStation.uf})`
              : 'Clique em um ponto'}
          </div>
        </div>
      </div>
    </div>
  )
}
