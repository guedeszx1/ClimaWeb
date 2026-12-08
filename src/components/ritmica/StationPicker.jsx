import { useEffect, useMemo, useState } from 'react'
import { MapPin, Search } from 'lucide-react'
import StationGlyph from '../synoptic/StationGlyph'
import GeoMap from '../map/GeoMap'
import { findFeatureAtPoint, getDomainLabel, getDomainShortLabel, resolveRegionKeyFromProps } from '../../domain/climaticDomains'
import { fmtInt, fmtNum } from '../../utils/format'
import { asset } from '../../utils/asset'

let cachedGeo = null
let cachedSubtypesGeo = null
let inflightGeo = null
let inflightSubtypes = null

function loadBrazilGeo() {
  if (cachedGeo) return Promise.resolve(cachedGeo)
  if (inflightGeo) return inflightGeo
  inflightGeo = fetch(asset('mapa_brasil_mendonca_macrotipos.json'))
    .then((res) => (res.ok ? res : fetch(asset('mapa_brasil_regioes.json'))))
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

function loadSubtypesGeo() {
  if (cachedSubtypesGeo) return Promise.resolve(cachedSubtypesGeo)
  if (inflightSubtypes) return inflightSubtypes
  inflightSubtypes = fetch(asset('mapa_brasil_mendonca.json'))
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      cachedSubtypesGeo = data
      return data
    })
    .catch(() => null)
    .finally(() => {
      inflightSubtypes = null
    })
  return inflightSubtypes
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
  const [subtypesGeo, setSubtypesGeo] = useState(cachedSubtypesGeo)

  useEffect(() => {
    let cancelled = false
    if (!geoData) {
      loadBrazilGeo()
        .then((data) => {
          if (!cancelled) setGeoData(data)
        })
        .catch(() => {
          // mini-map degrades gracefully to list-only if GeoJSON fails
        })
    }
    if (!subtypesGeo) {
      loadSubtypesGeo().then((data) => {
        if (!cancelled && data) setSubtypesGeo(data)
      })
    }
    return () => {
      cancelled = true
    }
  }, [geoData, subtypesGeo])

  const enrichedStations = useMemo(() => {
    if (!subtypesGeo) return stations
    return stations.map((st) => {
      if (typeof st.lon !== 'number' || typeof st.lat !== 'number') {
        return { ...st, subtipo: null, subtipoDesc: '', macrotipo: null, outsidePolygons: true }
      }
      const feat = findFeatureAtPoint(st.lon, st.lat, subtypesGeo)
      if (!feat?.properties) {
        return { ...st, subtipo: null, subtipoDesc: '', macrotipo: null, outsidePolygons: true }
      }
      return {
        ...st,
        subtipo: feat.properties.subtipo || null,
        subtipoDesc: feat.properties.descricao || '',
        macrotipo: resolveRegionKeyFromProps(feat.properties) || null,
        outsidePolygons: false
      }
    })
  }, [stations, subtypesGeo])

  const filteredStations = useMemo(() => {
    const q = search.trim().toLowerCase()
    return enrichedStations.filter((st) => {
      if (regionFilter !== 'Todas' && (st.macrotipo || st.regiao) !== regionFilter) return false
      if (!q) return true
      return (
        st.cod.toLowerCase().includes(q) ||
        st.nome.toLowerCase().includes(q) ||
        st.uf.toLowerCase().includes(q) ||
        (st.subtipo && st.subtipo.toLowerCase().includes(q))
      )
    })
  }, [enrichedStations, search, regionFilter])

  const mapStations = useMemo(() => {
    const map = new Map(filteredStations.map((st) => [st.cod, st]))
    if (selectedCod && !map.has(selectedCod)) {
      const sel = enrichedStations.find((st) => st.cod === selectedCod)
      if (sel) map.set(sel.cod, sel)
    }
    if (compareCod && !map.has(compareCod)) {
      const cmp = enrichedStations.find((st) => st.cod === compareCod)
      if (cmp) map.set(cmp.cod, cmp)
    }
    return Array.from(map.values())
  }, [filteredStations, enrichedStations, selectedCod, compareCod])

  const selectedStation = useMemo(
    () => enrichedStations.find((s) => s.cod === selectedCod) || null,
    [enrichedStations, selectedCod]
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
        <div className="cw-segmented" role="group" aria-label="Filtrar estações por domínio climático" style={{ maxWidth: '100%' }}>
          {REGIONS.map((reg) => {
            const active = regionFilter === reg
            return (
              <button
                key={reg}
                type="button"
                aria-pressed={active}
                title={reg === 'Todas' ? 'Todos os domínios' : getDomainLabel(reg)}
                onClick={() => setRegionFilter(reg)}
                className="cw-segmented-btn"
              >
                {reg === 'Todas' ? 'Todas' : getDomainShortLabel(reg)}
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
                  {st.cod} · {st.nome} ({st.uf}) — {st.outsidePolygons ? 'Fora dos polígonos' : getDomainShortLabel(st.macrotipo || st.regiao)}
                  {st.subtipo ? ` [${st.subtipo}]` : ''}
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
                <span>
                  Domínio:{' '}
                  <strong style={{ color: 'var(--ink)' }}>
                    {selectedStation.outsidePolygons
                      ? 'Fora dos polígonos'
                      : getDomainLabel(selectedStation.macrotipo || selectedStation.regiao)}
                  </strong>
                  {selectedStation.subtipo && (
                    <span style={{ fontFamily: 'var(--font-mono)', marginLeft: '6px', color: 'var(--ink)' }}>
                      · Subtipo {selectedStation.subtipo}{selectedStation.subtipoDesc ? ` (${selectedStation.subtipoDesc})` : ''}
                    </span>
                  )}
                </span>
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
          <GeoMap
            geoData={geoData}
            subtypesGeo={subtypesGeo}
            stations={mapStations}
            selectedCod={selectedCod}
            compareCod={compareCod}
            onSelectStation={onSelectStation}
          />
        </div>
      </div>
    </div>
  )
}
