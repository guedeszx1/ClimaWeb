import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  Columns2,
  Compass,
  Copy,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  RefreshCw
} from 'lucide-react'
import FigureFrame from '../FigureFrame'
import GlossaryTerm from '../GlossaryTerm'
import { GLOSSARIO } from '../../constants/glossario'
import { fmtInt } from '../../utils/format'
import {
  buildDailySeries,
  fetchEstacaoDiario,
  fetchEstacoesIndex,
  resetRitmicaCache
} from '../../services/ritmicaService'
import {
  MONTH_NAMES_PT,
  PANELS_CONFIG,
  SEASON_PRESETS,
  daysBetweenUtc,
  formatDateBr,
  getRangeForPreset
} from './ritmicaConstants'
import StationPicker from './StationPicker'
import RitmicaChart from './RitmicaChart'
import WindCompassLegend from './WindCompassLegend'
import DayDetailCard from './DayDetailCard'
import { buildAbntCitation, exportRitmicaCsv, exportRitmicaVector } from './ritmicaExport'
import { CANONICAL_EPISODES } from './episodes'
import GuidedRitmica from './guided/GuidedRitmica'
import './ritmica.css'

const DEFAULT_PANELS = Object.fromEntries(PANELS_CONFIG.map((p) => [p.id, p.defaultOn]))

const MASS_LEGEND_KEYS = ['mEc', 'mEa', 'mTa', 'mTc', 'mPa', 'Não Informada']

export default function AnaliseRitmicaSection({
  allData = [],
  theme = 'light',
  onOpenDayInDaily
}) {
  const [indexState, setIndexState] = useState({ status: 'loading', stations: [], error: '' })
  const [indexRetry, setIndexRetry] = useState(0)

  const [selectedCod, setSelectedCod] = useState('')
  const [stationState, setStationState] = useState({ cod: '', status: 'idle', data: null, error: '' })
  const [stationRetry, setStationRetry] = useState(0)

  const [selectedYear, setSelectedYear] = useState(null)
  const [rangeMode, setRangeMode] = useState('ano') // 'ano' | 'estacao' | 'mes' | 'custom'
  const [showFullYear, setShowFullYear] = useState(false)
  const [selectedSeason, setSelectedSeason] = useState('verao')
  const [selectedMonth, setSelectedMonth] = useState(1)
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  const [enabledPanels, setEnabledPanels] = useState(DEFAULT_PANELS)
  const [selectedDayStr, setSelectedDayStr] = useState('')
  const [exportStatus, setExportStatus] = useState('')
  const [guidedOpen, setGuidedOpen] = useState(false)
  const [highlightedPanels, setHighlightedPanels] = useState([])
  const [activeEpisodeId, setActiveEpisodeId] = useState('')

  // Compare mode (optional 2nd station or 2nd year)
  const [compareOpen, setCompareOpen] = useState(false)
  const [compareType, setCompareType] = useState('year') // 'year' | 'station'
  const [compareYear, setCompareYear] = useState(null)
  const [compareCod, setCompareCod] = useState('')
  const [compareStationState, setCompareStationState] = useState({ cod: '', status: 'idle', data: null, error: '' })

  const handleSelectStation = (cod) => {
    setSelectedCod(cod)
    setSelectedDayStr('')
    setActiveEpisodeId('')
  }

  const handleLoadEpisode = (ep) => {
    setSelectedCod(ep.cod)
    setRangeMode('custom')
    setCustomStart(ep.startDate)
    setCustomEnd(ep.endDate)
    setSelectedDayStr(ep.focusDate || '')
    setActiveEpisodeId(ep.id)
    setCompareOpen(false)
  }

  // 1. Load station index
  useEffect(() => {
    let cancelled = false
    fetchEstacoesIndex()
      .then((stations) => {
        if (cancelled) return
        setIndexState({ status: 'ready', stations, error: '' })
        if (stations.length > 0) {
          setSelectedCod((prev) => {
            if (prev && stations.some((s) => s.cod === prev)) return prev
            const defaultSt =
              stations.find((s) => s.cod === 'A002') ||
              stations.find((s) => s.cod === 'A001') ||
              stations.find((s) => s.anos?.length > 0) ||
              stations[0]
            return defaultSt.cod
          })
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setIndexState({
            status: 'error',
            stations: [],
            error: err?.message || 'Erro ao carregar índice de estações INMET.'
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [indexRetry])

  const selectedStationMeta = useMemo(
    () => indexState.stations.find((s) => s.cod === selectedCod) || null,
    [indexState.stations, selectedCod]
  )

  // 2. Load selected station daily JSON
  useEffect(() => {
    if (!selectedCod) return
    let cancelled = false

    fetchEstacaoDiario(selectedCod)
      .then((data) => {
        if (!cancelled) {
          setStationState({ cod: selectedCod, status: 'ready', data, error: '' })
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStationState({
            cod: selectedCod,
            status: 'error',
            data: null,
            error: err?.message || `Dados da estação ${selectedCod} indisponíveis.`
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [selectedCod, stationRetry])

  const effectiveStationState = useMemo(() => {
    if (!selectedCod) return { status: 'idle', data: null, error: '' }
    if (stationState.cod !== selectedCod) return { status: 'loading', data: null, error: '' }
    return stationState
  }, [selectedCod, stationState])

  // Available years limited to station.anos (or derivedYears fallback)
  const availableYears = useMemo(() => {
    if (selectedStationMeta?.anos?.length > 0) return selectedStationMeta.anos
    if (effectiveStationState.data?.derivedYears?.length > 0) return effectiveStationState.data.derivedYears
    return []
  }, [selectedStationMeta, effectiveStationState.data])

  const climaYearsForRegion = useMemo(() => {
    const reg = effectiveStationState.data?.regiao || selectedStationMeta?.regiao || ''
    if (!reg || !Array.isArray(allData) || allData.length === 0) return new Set()
    const years = new Set()
    allData.forEach((rec) => {
      if (rec?.regiao === reg && rec?.data_exibicao && rec?.massa_de_ar_final) {
        const y = Number(String(rec.data_exibicao).slice(0, 4))
        if (!Number.isNaN(y)) years.add(y)
      }
    })
    return years
  }, [allData, effectiveStationState.data, selectedStationMeta])

  const effectiveYear = useMemo(() => {
    if (availableYears.length === 0) return null
    if (selectedYear && availableYears.includes(selectedYear)) return selectedYear
    const withAirMass = availableYears.find((y) => climaYearsForRegion.has(y))
    return withAirMass ?? availableYears[0]
  }, [availableYears, selectedYear, climaYearsForRegion])

  const yearDataExtent = useMemo(() => {
    if (!effectiveYear || effectiveStationState.status !== 'ready' || !effectiveStationState.data?.records) {
      return { minDate: '', maxDate: '', isPartial: false }
    }
    const prefix = `${effectiveYear}-`
    let minDate = ''
    let maxDate = ''
    effectiveStationState.data.records.forEach((r) => {
      if (!r?.data || !r.data.startsWith(prefix)) return
      const hasValid = (typeof r.n_h === 'number' && r.n_h > 0) || r.t_med !== null
      if (!hasValid) return
      if (!minDate || r.data < minDate) minDate = r.data
      if (!maxDate || r.data > maxDate) maxDate = r.data
    })
    const isPartial = Boolean(maxDate && maxDate < `${effectiveYear}-12-31`)
    return { minDate, maxDate, isPartial }
  }, [effectiveYear, effectiveStationState])

  // Compute active [startDate, endDate]
  const { startDate, endDate, rangeError } = useMemo(() => {
    if (rangeMode === 'custom') {
      if (!customStart || !customEnd) {
        return { startDate: '', endDate: '', rangeError: 'Informe as datas inicial e final.' }
      }
      if (customStart > customEnd) {
        return { startDate: '', endDate: '', rangeError: 'A data inicial deve ser anterior à data final.' }
      }
      const diff = daysBetweenUtc(customStart, customEnd)
      if (diff > 366) {
        return {
          startDate: '',
          endDate: '',
          rangeError: `Intervalo selecionado tem ${diff} dias; o máximo permitido é 366 dias.`
        }
      }
      return { startDate: customStart, endDate: customEnd, rangeError: '' }
    }

    if (!effectiveYear) return { startDate: '', endDate: '', rangeError: '' }
    const presetVal =
      rangeMode === 'estacao' ? selectedSeason : rangeMode === 'mes' ? selectedMonth : null
    const { startDate: s, endDate: e } = getRangeForPreset(effectiveYear, rangeMode, presetVal)

    if (rangeMode === 'ano' && !showFullYear && yearDataExtent.isPartial && yearDataExtent.maxDate) {
      return {
        startDate: yearDataExtent.minDate && yearDataExtent.minDate > s ? yearDataExtent.minDate : s,
        endDate: yearDataExtent.maxDate,
        rangeError: ''
      }
    }

    return { startDate: s, endDate: e, rangeError: '' }
  }, [rangeMode, effectiveYear, selectedSeason, selectedMonth, customStart, customEnd, showFullYear, yearDataExtent])

  // Initialize customStart/customEnd when switching to custom
  const handleRangeModeChange = (nextMode) => {
    if (nextMode === 'custom' && (!customStart || !customEnd) && startDate && endDate) {
      setCustomStart(startDate)
      setCustomEnd(endDate)
    }
    setRangeMode(nextMode)
  }

  // 3. Build daily series joining station obs + clima_registros regional mass
  const dailySeries = useMemo(() => {
    if (effectiveStationState.status !== 'ready' || !effectiveStationState.data || !startDate || !endDate) return []
    return buildDailySeries({
      stationRecords: effectiveStationState.data.records,
      climaRecords: allData,
      regiao: effectiveStationState.data.regiao || selectedStationMeta?.regiao || '',
      startDate,
      endDate
    })
  }, [effectiveStationState, allData, selectedStationMeta, startDate, endDate])

  const selectedDayObj = useMemo(
    () => (selectedDayStr ? dailySeries.find((d) => d.data === selectedDayStr) || null : null),
    [dailySeries, selectedDayStr]
  )

  const effectiveCompareYear = useMemo(() => {
    if (availableYears.length === 0) return null
    if (compareYear && availableYears.includes(compareYear)) return compareYear
    return availableYears.length > 1 ? availableYears[1] : availableYears[0]
  }, [availableYears, compareYear])

  const effectiveCompareCod = useMemo(() => {
    if (compareCod && indexState.stations.some((s) => s.cod === compareCod)) return compareCod
    const alt = indexState.stations.find((s) => s.cod !== selectedCod)
    return alt ? alt.cod : ''
  }, [compareCod, indexState.stations, selectedCod])

  // Compare mode: load 2nd station if needed
  useEffect(() => {
    if (!compareOpen || compareType !== 'station' || !effectiveCompareCod || effectiveCompareCod === selectedCod) return
    let cancelled = false
    fetchEstacaoDiario(effectiveCompareCod)
      .then((data) => {
        if (!cancelled) setCompareStationState({ cod: effectiveCompareCod, status: 'ready', data, error: '' })
      })
      .catch((err) => {
        if (!cancelled) {
          setCompareStationState({
            cod: effectiveCompareCod,
            status: 'error',
            data: null,
            error: err?.message || `Dados da estação ${effectiveCompareCod} indisponíveis.`
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [compareOpen, compareType, effectiveCompareCod, selectedCod])

  const effectiveCompareStationState = useMemo(() => {
    if (!compareOpen || compareType !== 'station' || !effectiveCompareCod) {
      return { status: 'idle', data: null, error: '' }
    }
    if (effectiveCompareCod === selectedCod) return effectiveStationState
    if (compareStationState.cod !== effectiveCompareCod) return { status: 'loading', data: null, error: '' }
    return compareStationState
  }, [compareOpen, compareType, effectiveCompareCod, selectedCod, effectiveStationState, compareStationState])

  const compareSeries = useMemo(() => {
    if (!compareOpen) return []
    if (compareType === 'year') {
      if (effectiveStationState.status !== 'ready' || !effectiveStationState.data || !effectiveCompareYear) return []
      const presetVal =
        rangeMode === 'estacao' ? selectedSeason : rangeMode === 'mes' ? selectedMonth : null
      const mode = rangeMode === 'custom' ? 'ano' : rangeMode
      const { startDate: cs, endDate: ce } = getRangeForPreset(effectiveCompareYear, mode, presetVal)
      if (!cs || !ce) return []
      return buildDailySeries({
        stationRecords: effectiveStationState.data.records,
        climaRecords: allData,
        regiao: effectiveStationState.data.regiao || selectedStationMeta?.regiao || '',
        startDate: cs,
        endDate: ce
      })
    }
    if (effectiveCompareStationState.status !== 'ready' || !effectiveCompareStationState.data || !startDate || !endDate) {
      return []
    }
    const cmpMeta = indexState.stations.find((s) => s.cod === effectiveCompareCod)
    return buildDailySeries({
      stationRecords: effectiveCompareStationState.data.records,
      climaRecords: allData,
      regiao: effectiveCompareStationState.data.regiao || cmpMeta?.regiao || '',
      startDate,
      endDate
    })
  }, [
    compareOpen,
    compareType,
    effectiveCompareYear,
    effectiveCompareStationState,
    effectiveCompareCod,
    effectiveStationState,
    allData,
    selectedStationMeta,
    indexState.stations,
    rangeMode,
    selectedSeason,
    selectedMonth,
    startDate,
    endDate
  ])

  const togglePanel = (id) => {
    setEnabledPanels((prev) => ({ ...prev, [id]: prev[id] === false }))
  }

  const handleCopyCitation = async () => {
    if (!selectedStationMeta || !startDate || !endDate) return
    const text = buildAbntCitation({ station: selectedStationMeta, startDate, endDate })
    try {
      await navigator.clipboard.writeText(text)
      setExportStatus('Citação ABNT copiada!')
      setTimeout(() => setExportStatus(''), 3000)
    } catch {
      setExportStatus('Não foi possível copiar automaticamente.')
    }
  }

  const handleExport = async (format) => {
    if (!dailySeries.length || !selectedStationMeta) return
    const cmpStation = compareOpen && compareType === 'station'
      ? indexState.stations.find((s) => s.cod === effectiveCompareCod) || null
      : selectedStationMeta
    const cmpTitle = compareOpen
      ? compareType === 'year'
        ? `${selectedStationMeta.nome} (${selectedStationMeta.cod} · ${selectedStationMeta.uf}) — ${effectiveCompareYear}`
        : `${cmpStation?.nome || effectiveCompareCod} (${effectiveCompareCod} · ${cmpStation?.uf || ''})`
      : ''

    if (format === 'csv') {
      exportRitmicaCsv({
        series: dailySeries,
        station: selectedStationMeta,
        startDate,
        endDate,
        enabledPanels,
        compareSeries: compareOpen ? compareSeries : [],
        compareStation: cmpStation,
        compareLabel: compareOpen ? (compareType === 'year' ? `comparacao_${effectiveCompareYear}` : `comparacao_${effectiveCompareCod}`) : ''
      })
      return
    }
    setExportStatus(`Gerando ${format.toUpperCase()} A3...`)
    try {
      await exportRitmicaVector({
        series: dailySeries,
        enabledPanels,
        station: selectedStationMeta,
        startDate,
        endDate,
        compareSeries: compareOpen ? compareSeries : [],
        compareTitle: cmpTitle,
        format
      })
      setExportStatus('')
    } catch (err) {
      console.error('Erro na exportação:', err)
      setExportStatus('Erro ao exportar imagem.')
    }
  }

  const validDaysCount = useMemo(
    () => dailySeries.filter((d) => d.n_h !== null && d.n_h > 0).length,
    [dailySeries]
  )

  const hasAirMassInPeriod = useMemo(
    () => dailySeries.some((d) => Boolean(d.massa)),
    [dailySeries]
  )

  if (indexState.status === 'loading') {
    return (
      <div style={{ background: 'var(--sheet)', border: '1px solid var(--rule)', borderRadius: 'var(--radius-panel)', padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ height: '18px', width: '240px', background: 'var(--field-fill)', border: '1px solid var(--rule)', borderRadius: 'var(--radius)' }} />
        <div style={{ height: '140px', width: '100%', background: 'var(--field-fill)', border: '1px solid var(--rule)', borderRadius: 'var(--radius)' }} />
        <div style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>Carregando catálogo de estações INMET...</div>
      </div>
    )
  }

  if (indexState.status === 'error') {
    return (
      <div role="alert" style={{ background: 'var(--sheet)', border: '1px solid var(--warm)', borderRadius: 'var(--radius-panel)', padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--warm)' }}>
          <AlertTriangle size={20} />
          <div>
            <strong>Não foi possível carregar o índice de estações</strong>
            <p style={{ fontSize: '0.875rem', marginTop: '2px' }}>{indexState.error}</p>
          </div>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            resetRitmicaCache()
            setIndexState({ status: 'loading', stations: [], error: '' })
            setIndexRetry((k) => k + 1)
          }}
        >
          <RefreshCw size={14} /> Tentar novamente
        </button>
      </div>
    )
  }

  const stationLabel = selectedStationMeta
    ? `${selectedStationMeta.nome} (${selectedStationMeta.cod} · ${selectedStationMeta.uf})`
    : selectedCod

  return (
    <div className="ritmica-section" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div
        role="note"
        className="cw-surface"
        style={{
          padding: '10px 14px',
          fontSize: '0.8125rem',
          color: 'var(--ink-muted)'
        }}
      >
        Nota: os filtros globais da barra superior não se aplicam à Análise Rítmica. Selecione a estação INMET e o período diretamente nos controles abaixo.
      </div>
      {/* Controles: Seleção de estação e período */}
      <section style={{ background: 'var(--sheet)', border: '1px solid var(--rule)', borderRadius: 'var(--radius-panel)', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <StationPicker
          stations={indexState.stations}
          selectedCod={selectedCod}
          compareCod={compareOpen && compareType === 'station' ? effectiveCompareCod : ''}
          onSelectStation={handleSelectStation}
        />

        {/* Período e comparação */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px 18px',
            alignItems: 'flex-end',
            paddingTop: '12px',
            borderTop: '1px solid var(--rule)'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label htmlFor="ritmica-year" style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--ink-muted)' }}>
              Ano (≥300 dias válidos)
            </label>
            <select
              id="ritmica-year"
              value={effectiveYear ?? ''}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              disabled={availableYears.length === 0}
              style={{
                padding: '6px 10px',
                borderRadius: '2px',
                border: '1px solid var(--rule-strong)',
                background: 'var(--sheet)',
                color: 'var(--ink)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.875rem'
              }}
            >
              {availableYears.length === 0 ? (
                <option value="">Sem anos completos</option>
              ) : (
                availableYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))
              )}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--ink-muted)' }}>Recorte rápido</span>
            <div className="cw-segmented" role="group" aria-label="Recorte rápido de período">
              {[
                { id: 'ano', label: 'Ano inteiro' },
                { id: 'estacao', label: 'Estação do ano' },
                { id: 'mes', label: 'Mês' },
                { id: 'custom', label: 'Personalizado' }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={rangeMode === m.id}
                  onClick={() => handleRangeModeChange(m.id)}
                  className="cw-segmented-btn"
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {rangeMode === 'estacao' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label htmlFor="ritmica-season" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                Estação
              </label>
              <select
                id="ritmica-season"
                value={selectedSeason}
                onChange={(e) => setSelectedSeason(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--hairline)',
                  background: 'var(--bg-surface)',
                  color: 'var(--ink)',
                  fontSize: '0.8125rem'
                }}
              >
                {SEASON_PRESETS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
          )}

          {rangeMode === 'mes' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label htmlFor="ritmica-month" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                Mês
              </label>
              <select
                id="ritmica-month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                style={{
                  padding: '6px 10px',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--hairline)',
                  background: 'var(--bg-surface)',
                  color: 'var(--ink)',
                  fontSize: '0.8125rem'
                }}
              >
                {MONTH_NAMES_PT.map((name, idx) => (
                  <option key={name} value={idx + 1}>{name}</option>
                ))}
              </select>
            </div>
          )}

          {rangeMode === 'custom' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label htmlFor="ritmica-cstart" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                  Início
                </label>
                <input
                  id="ritmica-cstart"
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  style={{
                    padding: '5px 8px',
                    borderRadius: 'var(--radius)',
                    border: '1px solid var(--hairline)',
                    background: 'var(--bg-surface)',
                    color: 'var(--ink)',
                    fontSize: '0.8125rem'
                  }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label htmlFor="ritmica-cend" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                  Fim (máx. 366 dias)
                </label>
                <input
                  id="ritmica-cend"
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  style={{
                    padding: '5px 8px',
                    borderRadius: 'var(--radius)',
                    border: '1px solid var(--hairline)',
                    background: 'var(--bg-surface)',
                    color: 'var(--ink)',
                    fontSize: '0.8125rem'
                  }}
                />
              </div>
            </div>
          )}

          {rangeMode === 'ano' && yearDataExtent.isPartial && (
            <label className="cw-check" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
              <input
                type="checkbox"
                checked={showFullYear}
                onChange={(e) => setShowFullYear(e.target.checked)}
              />
              <span>Ano completo (até 31/12)</span>
            </label>
          )}

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setCompareOpen((v) => !v)}
              className="btn-secondary"
              aria-pressed={compareOpen}
              style={{
                borderColor: compareOpen ? 'var(--accent)' : undefined,
                color: compareOpen ? 'var(--accent)' : undefined
              }}
            >
              <Columns2 size={14} />
              <span>{compareOpen ? 'Fechar comparação' : 'Comparar'}</span>
            </button>
          </div>
        </div>

        {rangeError && (
          <div role="alert" style={{ fontSize: '0.875rem', color: 'var(--warm)', fontWeight: 500 }}>
            {rangeError}
          </div>
        )}

        {compareOpen && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px',
              alignItems: 'center',
              padding: '10px 12px',
              background: 'var(--field-fill)',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--rule)',
              fontSize: '0.875rem'
            }}
          >
            <strong>Comparar lado a lado com:</strong>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
              <input
                type="radio"
                name="compareType"
                checked={compareType === 'year'}
                onChange={() => setCompareType('year')}
              />
              Outro ano
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
              <input
                type="radio"
                name="compareType"
                checked={compareType === 'station'}
                onChange={() => setCompareType('station')}
              />
              Outra estação
            </label>

            {compareType === 'year' ? (
              <select
                value={effectiveCompareYear ?? ''}
                onChange={(e) => setCompareYear(Number(e.target.value))}
                aria-label="Ano de comparação"
                style={{
                  padding: '4px 8px',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--hairline)',
                  background: 'var(--bg-surface)',
                  color: 'var(--ink)'
                }}
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            ) : (
              <select
                value={effectiveCompareCod}
                onChange={(e) => setCompareCod(e.target.value)}
                aria-label="Estação de comparação"
                style={{
                  padding: '4px 8px',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--hairline)',
                  background: 'var(--bg-surface)',
                  color: 'var(--ink)',
                  maxWidth: '280px'
                }}
              >
                {indexState.stations.map((s) => (
                  <option key={s.cod} value={s.cod}>
                    {s.cod} · {s.nome} ({s.uf})
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {/* Episódios canônicos (dados confirmados INMET) */}
        <div className="ritmica-episodes-bar" role="group" aria-label="Episódios canônicos confirmados">
          <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--ink-muted)' }}>
            Episódios canônicos:
          </span>
          {CANONICAL_EPISODES.map((ep) => (
            <button
              key={ep.id}
              type="button"
              className="ritmica-episode-btn"
              aria-pressed={activeEpisodeId === ep.id}
              onClick={() => handleLoadEpisode(ep)}
            >
              {ep.titulo}
            </button>
          ))}
        </div>

        {/* Toggles de painéis */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 14px', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--rule)' }}>
          <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--ink-muted)' }}>
            Painéis visíveis:
          </span>
          {PANELS_CONFIG.map((p) => {
            const active = enabledPanels[p.id] !== false
            return (
              <label key={p.id} className="cw-check" style={{ fontSize: '0.8125rem' }}>
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => togglePanel(p.id)}
                />
                <span>{p.label}</span>
              </label>
            )
          })}
        </div>
      </section>

      {/* Figura principal */}
      <FigureFrame
        title={`Análise rítmica — ${stationLabel}`}
        headerRight={
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
            {exportStatus && (
              <span role="status" aria-live="polite" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
                {exportStatus}
              </span>
            )}
            <button
              type="button"
              className="btn-secondary"
              aria-pressed={guidedOpen}
              onClick={() => setGuidedOpen((v) => !v)}
              style={{
                padding: '5px 10px',
                fontSize: '0.8125rem',
                borderColor: guidedOpen ? 'var(--accent)' : undefined,
                color: guidedOpen ? 'var(--accent)' : undefined
              }}
            >
              <Compass size={13} /> Análise guiada
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={!dailySeries.length}
              onClick={handleCopyCitation}
              style={{ padding: '5px 10px', fontSize: '0.8125rem' }}
            >
              <Copy size={13} /> Copiar citação
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={!dailySeries.length || Boolean(exportStatus)}
              onClick={() => handleExport('png')}
              style={{ padding: '5px 10px', fontSize: '0.8125rem' }}
            >
              <ImageIcon size={13} /> PNG (A3)
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={!dailySeries.length || Boolean(exportStatus)}
              onClick={() => handleExport('svg')}
              style={{ padding: '5px 10px', fontSize: '0.8125rem' }}
            >
              <Download size={13} /> SVG
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={!dailySeries.length}
              onClick={() => handleExport('csv')}
              style={{ padding: '5px 10px', fontSize: '0.8125rem' }}
            >
              <FileSpreadsheet size={13} /> CSV
            </button>
          </div>
        }
        caption={
          startDate && endDate
            ? `n = ${fmtInt(dailySeries.length)} dias (${fmtInt(validDaysCount)} válidos) · período ${formatDateBr(startDate)} a ${formatDateBr(endDate)} · fonte INMET + ClimaWeb/LCGEA-UnB (* radiação global substitui nebulosidade)`
            : 'Selecione um período válido para gerar o gráfico.'
        }
        howToRead="Leia de cima para baixo na mesma data: quando uma frente fria (mPa, azul) avança, a pressão atmosférica sobe (A = alta), a temperatura cai, os ventos giram para o quadrante Sul e pode ocorrer chuva. Dias sem linha indicam ausência de dados na estação (sem interpolação). Passe o mouse para comparar todas as variáveis ou clique em um dia para abrir o detalhamento lateral."
        method="Gráfico baseado na Análise Rítmica de Monteiro (1971), adaptado para estações automáticas do INMET em dia UTC. Como estações automáticas não registram cobertura de nuvens (nebulosidade em décimos), o painel correspondente exibe a radiação solar global diária (MJ/m²). A faixa inferior de Sistema Atmosférico reflete a classificação regional diária (massa_de_ar_final) da macrorregião da estação no banco ClimaWeb/LCGEA-UnB. As barbelas de vento no modelo de estação seguem a convenção da OMM para o Hemisfério Sul (barbelas à esquerda do eixo olhando a favor do vento; meia barbela = 2,5 m/s, barbela cheia = 5 m/s)."
      >
        {effectiveStationState.status === 'loading' ? (
          <div className="ritmica-loading" role="status" aria-live="polite" aria-busy="true">
            <div className="ritmica-loading-head">
              <span className="ritmica-loading-spinner" aria-hidden="true" />
              <div>
                <strong>Carregando a estação {selectedStationMeta ? `${selectedStationMeta.nome} (${selectedStationMeta.cod} · ${selectedStationMeta.uf})` : selectedCod}</strong>
                <span>Baixando a série diária do INMET e cruzando com as massas de ar…</span>
              </div>
            </div>
            <div className="ritmica-loading-panels" aria-hidden="true">
              {['Pressão', 'Temperatura', 'Umidade', 'Vento', 'Chuva', 'Radiação', 'Sistema atmosférico'].map((p, i) => (
                <div key={p} className="ritmica-loading-panel" style={{ animationDelay: `${i * 90}ms` }}>
                  <span>{p}</span>
                  <div className="ritmica-loading-bar" />
                </div>
              ))}
            </div>
          </div>
        ) : effectiveStationState.status === 'error' ? (
          <div
            role="alert"
            style={{
              padding: '20px',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--warm)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              color: 'var(--warm)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertTriangle size={18} />
              <div>
                <strong>Dados da estação indisponíveis</strong>
                <p style={{ fontSize: '0.875rem', marginTop: '2px' }}>{effectiveStationState.error}</p>
              </div>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                resetRitmicaCache(selectedCod)
                setStationState({ cod: '', status: 'idle', data: null, error: '' })
                setStationRetry((k) => k + 1)
              }}
            >
              <RefreshCw size={14} /> Tentar novamente
            </button>
          </div>
        ) : dailySeries.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
            <Calendar size={24} style={{ marginBottom: '8px', opacity: 0.6 }} />
            <div>Nenhum dia disponível para os parâmetros selecionados.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {activeEpisodeId && (() => {
              const ep = CANONICAL_EPISODES.find((item) => item.id === activeEpisodeId)
              if (!ep) return null
              return (
                <div
                  role="status"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius)',
                    background: 'var(--field-fill)',
                    border: '1px solid var(--accent)',
                    fontSize: '0.8125rem',
                    color: 'var(--ink)',
                    lineHeight: 1.5
                  }}
                >
                  <strong>{ep.titulo} ({ep.subtitulo}):</strong> {ep.oQueObservar}{' '}
                  <span style={{ color: 'var(--ink-muted)' }}>Evidência: {ep.evidencia}</span>
                </div>
              )
            })()}
            {guidedOpen && (
              <GuidedRitmica
                onHighlightPanels={setHighlightedPanels}
                onClose={() => setGuidedOpen(false)}
              />
            )}
            {!hasAirMassInPeriod && enabledPanels.massa !== false && (
              <div
                role="status"
                style={{
                  padding: '8px 12px',
                  borderRadius: 'var(--radius)',
                  background: 'var(--bg-surface-alt)',
                  border: '1px solid var(--hairline)',
                  fontSize: '0.8125rem',
                  color: 'var(--ink-muted)'
                }}
              >
                Sem registros de classificação de massas de ar para a macrorregião <strong>{selectedStationMeta?.regiao || '—'}</strong> neste período — faixa de Sistema Atmosférico exibida como Não Informada.
              </div>
            )}
            {compareOpen ? (
              <div className="ritmica-compare-grid">
                <div>
                  <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '6px' }}>
                    Principal: {stationLabel} ({formatDateBr(startDate)} – {formatDateBr(endDate)})
                  </div>
                  <RitmicaChart
                    series={dailySeries}
                    enabledPanels={enabledPanels}
                    theme={theme}
                    onSelectDay={setSelectedDayStr}
                    stationLabel={stationLabel}
                    highlightedPanels={highlightedPanels}
                  />
                </div>
                <div>
                  <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '6px' }}>
                    Comparação:{' '}
                    {compareType === 'year'
                      ? `${stationLabel} (${effectiveCompareYear})`
                      : `${effectiveCompareCod} (${formatDateBr(startDate)} – ${formatDateBr(endDate)})`}
                  </div>
                  {effectiveCompareStationState.status === 'loading' && compareType === 'station' ? (
                    <div style={{ padding: '48px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.8125rem' }}>
                      Carregando estação {effectiveCompareCod}...
                    </div>
                  ) : effectiveCompareStationState.status === 'error' && compareType === 'station' ? (
                    <div style={{ padding: '24px', color: 'var(--danger)', fontSize: '0.8125rem' }}>
                      {effectiveCompareStationState.error}
                    </div>
                  ) : (
                    <RitmicaChart
                      series={compareSeries}
                      enabledPanels={enabledPanels}
                      theme={theme}
                      onSelectDay={setSelectedDayStr}
                      stationLabel={compareType === 'year' ? `${stationLabel} (${effectiveCompareYear})` : effectiveCompareCod}
                    />
                  )}
                </div>
              </div>
            ) : (
              <div className={`ritmica-main-grid ${selectedDayObj ? 'has-detail' : ''}`}>
                <RitmicaChart
                  series={dailySeries}
                  enabledPanels={enabledPanels}
                  theme={theme}
                  onSelectDay={setSelectedDayStr}
                  stationLabel={stationLabel}
                  highlightedPanels={highlightedPanels}
                />
                {selectedDayObj && (
                  <DayDetailCard
                    day={selectedDayObj}
                    station={selectedStationMeta}
                    onClose={() => setSelectedDayStr('')}
                    onOpenDayInDaily={onOpenDayInDaily}
                  />
                )}
              </div>
            )}

            {/* Legenda integrada abaixo do gráfico */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: '16px',
                paddingTop: '14px',
                borderTop: '1px solid var(--rule)'
              }}
            >
              <div>
                <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '8px' }}>
                  Temperatura e pressão
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8125rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '24px', height: '3px', background: '#DC2626', display: 'inline-block' }} />
                    <span>Temperatura máxima</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '24px', height: '3px', background: '#16A34A', display: 'inline-block' }} />
                    <span>Temperatura média</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '24px', height: '3px', background: '#2563EB', display: 'inline-block' }} />
                    <span>Temperatura mínima</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                    <span style={{ fontWeight: 700, color: 'var(--accent)' }}>A</span>
                    <span>alta</span>
                    <span style={{ color: 'var(--ink-muted)' }}>·</span>
                    <span style={{ fontWeight: 700, color: 'var(--warm)' }}>B</span>
                    <span>baixa (extremos de pressão)</span>
                  </div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '4px' }}>
                  Direção do vento (setor dominante)
                </div>
                <WindCompassLegend compact />
              </div>

              <div>
                <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '8px' }}>
                  Sistemas atmosféricos (macrorregião)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.8125rem' }}>
                  {MASS_LEGEND_KEYS.map((key) => {
                    const info = GLOSSARIO[key]
                    return (
                      <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            width: '18px',
                            height: '12px',
                            borderRadius: '2px',
                            background: info.cor,
                            display: 'inline-block',
                            border: '1px solid rgba(0,0,0,0.18)',
                            flexShrink: 0
                          }}
                        />
                        {key === 'Não Informada' ? (
                          <span>Não Informada</span>
                        ) : (
                          <span>
                            <GlossaryTerm term={key} /> — {info.nome}
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </FigureFrame>
    </div>
  )
}
