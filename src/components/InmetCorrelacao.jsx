import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import EChart from '../charts/EChart'
import { FONT_MONO } from '../charts/chartTheme'
import FigureFrame from './FigureFrame'
import GlossaryTerm from './GlossaryTerm'
import MassBadge from './MassBadge'
import { WindBarbMini } from './synoptic/StationGlyph'
import { GLOSSARIO, normalizeMass } from '../constants/glossario'
import { getDomainLabel } from '../domain/climaticDomains'
import { getMassHex, getPlotTheme } from '../constants/themeTokens'
import { fetchInmetRegiaoDiario, resetInmetCache } from '../services/inmetService'
import { medianAndIqr, quantile } from '../utils/stats'
import { fmtInt, fmtNum, fmtPct } from '../utils/format'
import { escapeHtml } from '../utils/escapeHtml'

const CARDINAL_16 = [
  'N', 'NNE', 'NE', 'ENE',
  'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW',
  'W', 'WNW', 'NW', 'NNW'
]

const hexToRgba = (hex, alpha) => {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return `rgba(148, 163, 184, ${alpha})`
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

const fmt = (val, digits = 1) => fmtNum(val, digits)

const fmtMedIqr = (stat, digits = 1) => {
  if (!stat || stat.median === null) return '—'
  return `${fmtNum(stat.median, digits)} (${fmtNum(stat.iqr, digits)})`
}

const degToCardinal = (deg) => {
  if (typeof deg !== 'number' || Number.isNaN(deg)) return '—'
  const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16
  return CARDINAL_16[idx]
}

const circularMeanDeg = (rows) => {
  let sumSin = 0
  let sumCos = 0
  let count = 0

  rows.forEach((r) => {
    if (typeof r.v_dir !== 'number' || Number.isNaN(r.v_dir)) return
    const weight = typeof r.v_vel === 'number' && !Number.isNaN(r.v_vel) && r.v_vel > 0 ? r.v_vel : 1
    const rad = (r.v_dir * Math.PI) / 180
    sumSin += Math.sin(rad) * weight
    sumCos += Math.cos(rad) * weight
    count++
  })

  if (!count || (Math.abs(sumSin) < 1e-9 && Math.abs(sumCos) < 1e-9)) return null
  const angle = (Math.atan2(sumSin, sumCos) * 180) / Math.PI
  return (angle + 360) % 360
}

export default function InmetCorrelacao({ filteredData = [], selectedRegions = [], theme = 'light' }) {
  const [inmetState, setInmetState] = useState({ status: 'loading', data: null, error: '' })
  const [retryKey, setRetryKey] = useState(0)
  const [selectedWindMass, setSelectedWindMass] = useState('Todas')
  const [selectedRegion, setSelectedRegion] = useState('')

  useEffect(() => {
    let cancelled = false

    fetchInmetRegiaoDiario()
      .then((payload) => {
        if (!cancelled) {
          setInmetState({ status: 'ready', data: payload, error: '' })
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setInmetState({
            status: 'error',
            data: null,
            error: err?.message || 'Erro ao carregar dados das estações INMET.'
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [retryKey])

  const handleRetry = () => {
    resetInmetCache()
    setInmetState({ status: 'loading', data: null, error: '' })
    setRetryKey((k) => k + 1)
  }

  const inmetIndex = useMemo(() => {
    const map = new Map()
    const records = inmetState.data?.records || []
    records.forEach((rec) => {
      if (rec.data && rec.regiao) {
        map.set(`${rec.data}::${rec.regiao}`, rec)
      }
    })
    return map
  }, [inmetState.data])

  const joinedData = useMemo(() => {
    if (!inmetIndex.size || !filteredData.length) return []
    const rows = []
    filteredData.forEach((item) => {
      if (!item.data_exibicao || !item.regiao) return
      const station = inmetIndex.get(`${item.data_exibicao}::${item.regiao}`)
      if (!station) return
      rows.push({
        data: item.data_exibicao,
        regiao: item.regiao,
        massa: normalizeMass(item.massa_de_ar_final),
        ...station
      })
    })
    return rows
  }, [filteredData, inmetIndex])

  const periodLabel = useMemo(() => {
    const dates = joinedData.map((r) => r.data).filter(Boolean).sort()
    return dates.length ? `${dates[0]} a ${dates[dates.length - 1]}` : 'sem período'
  }, [joinedData])

  const activeMasses = useMemo(() => {
    const present = new Set(joinedData.map((r) => r.massa))
    return Object.keys(GLOSSARIO).filter((m) => present.has(m))
  }, [joinedData])

  const availableRegions = useMemo(() => {
    return [...new Set(joinedData.map((r) => r.regiao))].sort()
  }, [joinedData])

  const effectiveWindMass =
    selectedWindMass === 'Todas' || activeMasses.includes(selectedWindMass)
      ? selectedWindMass
      : 'Todas'

  const preferredRegion = selectedRegions.find((r) => availableRegions.includes(r))
  const effectiveRegion = availableRegions.includes(selectedRegion)
    ? selectedRegion
    : (preferredRegion || availableRegions[0] || '')

  const plotTheme = useMemo(() => getPlotTheme(theme), [theme])
  const windChartsRef = useRef({})
  const boxChartsRef = useRef({})
  const timelineChartsRef = useRef({ tempHum: null, prec: null })

  // 1) Wind rose options per mass (ECharts polar bar small multiples)
  const windRoseByMass = useMemo(() => {
    const sumsByMass = {}
    const daysByMass = {}
    activeMasses.forEach((m) => {
      sumsByMass[m] = Array(16).fill(0)
      daysByMass[m] = 0
    })

    joinedData.forEach((row) => {
      daysByMass[row.massa] = (daysByMass[row.massa] || 0) + 1
      if (!Array.isArray(row.rosa) || row.rosa.length !== 16) return
      const bucket = sumsByMass[row.massa]
      if (!bucket) return
      for (let i = 0; i < 16; i++) {
        bucket[i] += Number(row.rosa[i]) || 0
      }
    })

    let maxPct = 0
    const rawItems = activeMasses.map((mass) => {
      const hex = getMassHex(mass)
      const bucket = sumsByMass[mass] || Array(16).fill(0)
      const totalObs = bucket.reduce((a, b) => a + b, 0)
      const pctValues = totalObs > 0
        ? bucket.map((v) => Number(((v / totalObs) * 100).toFixed(2)))
        : Array(16).fill(0)
      pctValues.forEach((v) => {
        if (v > maxPct) maxPct = v
      })
      return {
        mass,
        hex,
        nDays: daysByMass[mass] || 0,
        totalObs,
        pctValues
      }
    })

    const maxRadial = Math.max(10, Math.ceil(maxPct * 1.15))

    const items = rawItems.map((it) => ({
      ...it,
      option: {
        tooltip: {
          trigger: 'item',
          formatter: (p) => `${escapeHtml(it.mass)} · ${escapeHtml(p.name)}: <strong>${fmtPct(Number(p.value), 1)}</strong>`
        },
        polar: { radius: '78%' },
        angleAxis: {
          type: 'category',
          data: CARDINAL_16,
          startAngle: 90,
          clockwise: true,
          axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, fontSize: 10 },
          axisLine: { lineStyle: { color: plotTheme.grid } },
          splitLine: { show: true, lineStyle: { color: plotTheme.grid } }
        },
        radiusAxis: {
          min: 0,
          max: maxRadial,
          splitNumber: 3,
          axisTick: { show: false },
          axisLabel: { show: false },
          splitLine: { lineStyle: { color: plotTheme.grid } }
        },
        series: [{
          type: 'bar',
          coordinateSystem: 'polar',
          data: it.pctValues,
          itemStyle: {
            color: hexToRgba(it.hex, 0.82),
            borderColor: it.hex,
            borderWidth: 1
          }
        }]
      }
    }))

    return { items, maxRadial }
  }, [joinedData, activeMasses, plotTheme])

  // 2) Box plot options for t_med, ur_med, p_med (scale: true + padded min/max from data)
  const boxPlotOptions = useMemo(() => {
    const buildOption = (field, unit) => {
      const categories = []
      const boxData = []
      let globalMin = Infinity
      let globalMax = -Infinity

      activeMasses.forEach((mass) => {
        const vals = joinedData
          .filter((r) => r.massa === mass && typeof r[field] === 'number' && !Number.isNaN(r[field]))
          .map((r) => r[field])
          .sort((a, b) => a - b)

        categories.push(`${mass} (n=${fmtInt(vals.length)})`)
        if (!vals.length) {
          boxData.push({ value: [0, 0, 0, 0, 0], itemStyle: { color: 'transparent', borderColor: 'transparent' } })
        } else {
          if (vals[0] < globalMin) globalMin = vals[0]
          if (vals[vals.length - 1] > globalMax) globalMax = vals[vals.length - 1]
          const hex = getMassHex(mass)
          boxData.push({
            value: [
              vals[0],
              quantile(vals, 0.25),
              quantile(vals, 0.5),
              quantile(vals, 0.75),
              vals[vals.length - 1]
            ],
            itemStyle: {
              color: hexToRgba(hex, 0.25),
              borderColor: hex,
              borderWidth: 1.5
            }
          })
        }
      })

      const hasBounds = Number.isFinite(globalMin) && Number.isFinite(globalMax)
      const span = hasBounds ? Math.max(1, globalMax - globalMin) : 10
      const pad = span * 0.12
      const yMin = hasBounds ? Number((globalMin - pad).toFixed(1)) : undefined
      const yMax = hasBounds ? Number((globalMax + pad).toFixed(1)) : undefined

      return {
        tooltip: {
          trigger: 'item',
          formatter: (p) => {
            const v = p.value || []
            if (!v.length) return ''
            return [
              `<strong>${escapeHtml(p.name)}</strong>`,
              `Máx: ${fmtNum(Number(v[5]), 1)} ${unit}`,
              `Q3: ${fmtNum(Number(v[4]), 1)} ${unit}`,
              `Mediana: ${fmtNum(Number(v[3]), 1)} ${unit}`,
              `Q1: ${fmtNum(Number(v[2]), 1)} ${unit}`,
              `Mín: ${fmtNum(Number(v[1]), 1)} ${unit}`
            ].join('<br/>')
          }
        },
        grid: { left: 10, right: 12, top: 14, bottom: 52, containLabel: true },
        xAxis: {
          type: 'category',
          data: categories,
          axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, fontSize: 10, rotate: 18 },
          axisLine: { lineStyle: { color: plotTheme.grid } }
        },
        yAxis: {
          type: 'value',
          scale: true,
          min: yMin,
          max: yMax,
          name: unit,
          nameTextStyle: { color: plotTheme.muted, fontSize: 11 },
          axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, fontSize: 11, formatter: (v) => fmtNum(v, 1) },
          splitLine: { lineStyle: { color: plotTheme.grid } }
        },
        series: [{
          type: 'boxplot',
          data: boxData
        }]
      }
    }

    return {
      temp: buildOption('t_med', '°C'),
      humidity: buildOption('ur_med', '%'),
      pressure: buildOption('p_med', 'hPa')
    }
  }, [joinedData, activeMasses, plotTheme])

  // 3) Split daily timeline options (Panel 1: Temp+Humidity, Panel 2: Precipitation)
  const timelineOptions = useMemo(() => {
    if (!effectiveRegion) return { tempHumOption: null, precOption: null, nRows: 0 }
    const rows = joinedData
      .filter((r) => r.regiao === effectiveRegion)
      .sort((a, b) => a.data.localeCompare(b.data))

    if (!rows.length) return { tempHumOption: null, precOption: null, nRows: 0 }

    const dates = rows.map((r) => r.data)
    const maxPrec = rows.reduce((mx, r) => (typeof r.prec === 'number' && r.prec > mx ? r.prec : mx), 0)

    const markAreas = []
    let spanStart = rows[0].data
    let spanMass = rows[0].massa
    for (let i = 1; i <= rows.length; i++) {
      const curr = rows[i]
      if (!curr || curr.massa !== spanMass) {
        const spanEnd = rows[i - 1].data
        markAreas.push([
          {
            xAxis: spanStart,
            itemStyle: { color: hexToRgba(getMassHex(spanMass), 0.16) }
          },
          { xAxis: spanEnd }
        ])
        if (curr) {
          spanStart = curr.data
          spanMass = curr.massa
        }
      }
    }

    const tempHumOption = {
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          if (!params?.length) return ''
          const idx = params[0].dataIndex
          const row = rows[idx]
          const lines = params.map((p) => `${p.marker} ${escapeHtml(p.seriesName)}: <strong>${escapeHtml(p.value ?? '—')}</strong>`)
          return `<div><strong>${escapeHtml(row.data)}</strong> · ${escapeHtml(row.massa)}<br/>${lines.join('<br/>')}</div>`
        }
      },
      legend: { bottom: 0, textStyle: { color: plotTheme.text, fontSize: 12 } },
      grid: { left: 10, right: 12, top: 16, bottom: 48, containLabel: true },
      dataZoom: [{ type: 'inside' }],
      xAxis: {
        type: 'category',
        data: dates,
        axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, fontSize: 10 },
        axisLine: { lineStyle: { color: plotTheme.grid } }
      },
      yAxis: [
        {
          type: 'value',
          name: 'Temp (°C)',
          nameTextStyle: { color: plotTheme.muted, fontSize: 11 },
          axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, fontSize: 11, formatter: (v) => fmtNum(v, 1) },
          splitLine: { lineStyle: { color: plotTheme.grid } }
        },
        {
          type: 'value',
          name: 'Umidade (%)',
          min: 0,
          max: 100,
          nameTextStyle: { color: plotTheme.muted, fontSize: 11 },
          axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, fontSize: 11, formatter: '{value}%' },
          splitLine: { show: false }
        }
      ],
      series: [
        {
          name: 'Temp. Média (°C)',
          type: 'line',
          yAxisIndex: 0,
          symbol: 'circle',
          symbolSize: 4,
          itemStyle: { color: '#D55E00' },
          lineStyle: { color: '#D55E00', width: 2 },
          data: rows.map((r) => r.t_med),
          markArea: { silent: true, data: markAreas }
        },
        {
          name: 'Umidade (%)',
          type: 'line',
          yAxisIndex: 1,
          symbol: 'none',
          itemStyle: { color: '#0072B2' },
          lineStyle: { color: '#0072B2', width: 1.8, type: 'dashed' },
          data: rows.map((r) => r.ur_med)
        }
      ]
    }

    const precOption = {
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          const p = params?.[0]
          if (!p) return ''
          const row = rows[p.dataIndex]
          return `<strong>${escapeHtml(row.data)}</strong> · ${escapeHtml(row.massa)}<br/>Precipitação: <strong>${escapeHtml(p.value ?? '—')} mm</strong>`
        }
      },
      grid: { left: 10, right: 12, top: 16, bottom: 32, containLabel: true },
      dataZoom: [{ type: 'inside' }],
      xAxis: {
        type: 'category',
        data: dates,
        axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, fontSize: 10 },
        axisLine: { lineStyle: { color: plotTheme.grid } }
      },
      yAxis: {
        type: 'value',
        name: 'Precipitação (mm)',
        min: 0,
        max: Math.max(10, Math.ceil(maxPrec * 1.15)),
        nameTextStyle: { color: plotTheme.muted, fontSize: 11 },
        axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, fontSize: 11 },
        splitLine: { lineStyle: { color: plotTheme.grid } }
      },
      series: [{
        name: 'Precipitação (mm)',
        type: 'bar',
        itemStyle: { color: '#56B4E9' },
        data: rows.map((r) => r.prec),
        markArea: { silent: true, data: markAreas }
      }]
    }

    return { tempHumOption, precOption, nRows: rows.length }
  }, [joinedData, effectiveRegion, plotTheme])

  // 4) Summary table with Median (IQR) and n
  const summaryRows = useMemo(() => {
    return activeMasses.map((mass) => {
      const subset = joinedData.filter((r) => r.massa === mass)
      const vecDeg = circularMeanDeg(subset)
      let dominantWind = degToCardinal(vecDeg)

      if (dominantWind === '—') {
        const sectorTotals = Array(16).fill(0)
        subset.forEach((r) => {
          if (Array.isArray(r.rosa) && r.rosa.length === 16) {
            for (let i = 0; i < 16; i++) {
              sectorTotals[i] += Number(r.rosa[i]) || 0
            }
          }
        })
        let maxIdx = 0
        let maxVal = 0
        sectorTotals.forEach((v, idx) => {
          if (v > maxVal) {
            maxVal = v
            maxIdx = idx
          }
        })
        if (maxVal > 0) dominantWind = CARDINAL_16[maxIdx]
      }

      return {
        mass,
        color: getMassHex(mass),
        days: subset.length,
        tMed: medianAndIqr(subset.map((r) => r.t_med)),
        urMed: medianAndIqr(subset.map((r) => r.ur_med)),
        pMed: medianAndIqr(subset.map((r) => r.p_med)),
        prec: medianAndIqr(subset.map((r) => r.prec)),
        vVel: medianAndIqr(subset.map((r) => r.v_vel)),
        dominantWind,
        vecDeg
      }
    })
  }, [joinedData, activeMasses])

  const windCsvRows = useMemo(() => {
    const targetItems = effectiveWindMass === 'Todas'
      ? windRoseByMass.items
      : windRoseByMass.items.filter((i) => i.mass === effectiveWindMass)
    return targetItems.flatMap((it) =>
      CARDINAL_16.map((dir, idx) => ({
        massa: it.mass,
        setor: dir,
        frequencia_pct: it.pctValues[idx] ?? 0,
        n_dias: it.nDays,
        n_obs_horarias: it.totalObs
      }))
    )
  }, [windRoseByMass, effectiveWindMass])

  const windCsvHeaders = useMemo(
    () => [
      { key: 'massa', label: 'massa_de_ar' },
      { key: 'setor', label: 'setor_direcao' },
      { key: 'frequencia_pct', label: 'frequencia_pct' },
      { key: 'n_dias', label: 'n_dias' },
      { key: 'n_obs_horarias', label: 'n_obs_horarias' }
    ],
    []
  )

  const boxCsvHeaders = useMemo(
    () => [
      { key: 'data', label: 'data_iso' },
      { key: 'regiao', label: 'regiao' },
      { key: 'regiao', label: 'macrotipo', format: getDomainLabel },
      { key: 'massa', label: 'massa_de_ar_final' },
      { key: 't_med', label: 'temperatura_media_C' },
      { key: 'ur_med', label: 'umidade_relativa_pct' },
      { key: 'p_med', label: 'pressao_hpa' },
      { key: 'prec', label: 'precipitacao_mm' },
      { key: 'v_vel', label: 'vento_velocidade_ms' },
      { key: 'v_dir', label: 'vento_direcao_graus' }
    ],
    []
  )

  const timelineCsvRows = useMemo(
    () =>
      joinedData
        .filter((r) => r.regiao === effectiveRegion)
        .sort((a, b) => a.data.localeCompare(b.data)),
    [joinedData, effectiveRegion]
  )

  const summaryCsvRows = useMemo(
    () =>
      summaryRows.map((row) => ({
        massa: row.mass,
        n_dias: row.days,
        temp_med_C: row.tMed.median,
        temp_aiq_C: row.tMed.iqr,
        ur_med_pct: row.urMed.median,
        ur_aiq_pct: row.urMed.iqr,
        pressao_med_hpa: row.pMed.median,
        pressao_aiq_hpa: row.pMed.iqr,
        prec_med_mm: row.prec.median,
        prec_aiq_mm: row.prec.iqr,
        vento_vel_med_ms: row.vVel.median,
        vento_vel_aiq_ms: row.vVel.iqr,
        vento_dom_cardeal: row.dominantWind,
        vento_dom_graus: row.vecDeg !== null ? Number(row.vecDeg.toFixed(1)) : ''
      })),
    [summaryRows]
  )

  const summaryCsvHeaders = useMemo(
    () => [
      { key: 'massa', label: 'massa_de_ar' },
      { key: 'n_dias', label: 'n_dias' },
      { key: 'temp_med_C', label: 'temperatura_mediana_C' },
      { key: 'temp_aiq_C', label: 'temperatura_aiq_C' },
      { key: 'ur_med_pct', label: 'umidade_mediana_pct' },
      { key: 'ur_aiq_pct', label: 'umidade_aiq_pct' },
      { key: 'pressao_med_hpa', label: 'pressao_mediana_hpa' },
      { key: 'pressao_aiq_hpa', label: 'pressao_aiq_hpa' },
      { key: 'prec_med_mm', label: 'precipitacao_mediana_mm' },
      { key: 'prec_aiq_mm', label: 'precipitacao_aiq_mm' },
      { key: 'vento_vel_med_ms', label: 'vento_velocidade_mediana_ms' },
      { key: 'vento_vel_aiq_ms', label: 'vento_velocidade_aiq_ms' },
      { key: 'vento_dom_cardeal', label: 'vento_dominante_setor' },
      { key: 'vento_dom_graus', label: 'vento_dominante_graus' }
    ],
    []
  )

  if (inmetState.status === 'loading') {
    return (
      <div className="cw-surface" style={{ padding: '48px', textAlign: 'center', color: 'var(--ink-muted)' }}>
        <div style={{ display: 'inline-block', width: '24px', height: '24px', border: '2px solid var(--hairline)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '12px' }} />
        <div style={{ fontSize: '0.875rem' }}>Carregando séries diárias das estações INMET...</div>
      </div>
    )
  }

  if (inmetState.status === 'error') {
    return (
      <div className="cw-surface" style={{ padding: '24px', borderColor: 'var(--warning)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <AlertTriangle size={22} color="var(--warning)" />
          <div>
            <strong style={{ color: 'var(--ink)', fontSize: '0.9375rem' }}>Dados das estações INMET indisponíveis</strong>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.8125rem', marginTop: '2px' }}>{inmetState.error}</p>
          </div>
        </div>
        <button type="button" onClick={handleRetry} className="btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <RefreshCw size={14} /> Tentar novamente
        </button>
      </div>
    )
  }

  if (joinedData.length === 0) {
    return (
      <div className="cw-surface" style={{ padding: '36px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
        Nenhum registro INMET correspondente aos filtros selecionados (data e macrorregião).
      </div>
    )
  }

  return (
    <div className="cw-stack-lg">
      {/* Rosa dos ventos */}
      <FigureFrame
        title="Como varia a direção do vento de origem sob cada massa de ar?"
        exportSpec={{
          description: `rosa_ventos_${effectiveWindMass}`,
          usesInmet: true,
          massesPresent: effectiveWindMass === 'Todas' ? activeMasses : [effectiveWindMass],
          getCharts: () => {
            const target = effectiveWindMass === 'Todas' ? activeMasses : [effectiveWindMass]
            return target
              .map((m) => (windChartsRef.current[m] ? { chart: windChartsRef.current[m], label: m, width: 420, height: 280 } : null))
              .filter(Boolean)
          },
          hasSvg: effectiveWindMass !== 'Todas',
          csvHeaders: windCsvHeaders,
          csvRows: windCsvRows
        }}
        caption={
          <>
            n = {joinedData.length.toLocaleString('pt-BR')} pares região-dia · Período: {periodLabel} · Escala radial: 0–{windRoseByMass.maxRadial}% · Fonte: Estações automáticas INMET (dias <GlossaryTerm term="UTC">UTC</GlossaryTerm> 00–23h).
          </>
        }
        howToRead="As pétalas apontam para a direção de onde o vento sopra (convenção meteorológica). Todas as rosas compartilham a mesma escala percentual para permitir comparação direta entre massas."
        method="Contagem horária agregada em 16 setores de 22,5° a partir do Norte (sentido horário), normalizada pelo total de observações horárias válidas da própria massa de ar. Dias INMET agregados em UTC (00–23h)."
        headerRight={
          <div className="cw-segmented" role="group" aria-label="Selecionar massa de ar para rosa dos ventos">
            {['Todas', ...activeMasses].map((m) => (
              <button
                key={m}
                type="button"
                className="cw-segmented-btn"
                aria-pressed={effectiveWindMass === m}
                onClick={() => setSelectedWindMass(m)}
              >
                {m}
              </button>
            ))}
          </div>
        }
      >
        {effectiveWindMass === 'Todas' ? (
          <div className="cw-windrose-grid">
            {windRoseByMass.items.map((item) => (
              <div key={item.mass} className="cw-windrose-card">
                <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--ink)', textAlign: 'center', marginBottom: '4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                  <MassBadge mass={item.mass} bold />
                  <span className="tabular-nums" style={{ fontWeight: 400, color: 'var(--ink-muted)', fontSize: '0.8125rem' }}>(n={item.nDays} d · {item.totalObs.toLocaleString('pt-BR')} h)</span>
                </div>
                <EChart
                  option={item.option}
                  theme={theme}
                  height={240}
                  onChartReady={(c) => { windChartsRef.current[item.mass] = c }}
                  ariaLabel={`Rosa dos ventos para ${item.mass}`}
                  summary={`Frequência relativa de vento em 16 setores para ${item.mass} (${item.totalObs} observações).`}
                />
              </div>
            ))}
          </div>
        ) : (
          windRoseByMass.items
            .filter((i) => i.mass === effectiveWindMass)
            .map((item) => (
              <EChart
                key={item.mass}
                option={item.option}
                theme={theme}
                height={360}
                onChartReady={(c) => { windChartsRef.current[item.mass] = c }}
                ariaLabel={`Rosa dos ventos ampliada para ${item.mass}`}
                summary={`Frequência relativa de vento em 16 setores para ${item.mass}.`}
              />
            ))
        )}
      </FigureFrame>

      {/* Box plots */}
      <FigureFrame
        title="Como se distribuem temperatura, umidade e pressão atmosférica por massa de ar?"
        exportSpec={{
          description: 'boxplots_variaveis_inmet',
          usesInmet: true,
          massesPresent: activeMasses,
          getCharts: () =>
            ['Temperatura média (°C)', 'Umidade relativa (%)', 'Pressão atmosférica (hPa)']
              .map((k) => (boxChartsRef.current[k] ? { chart: boxChartsRef.current[k], label: k, width: 420, height: 280 } : null))
              .filter(Boolean),
          csvHeaders: boxCsvHeaders,
          csvRows: joinedData
        }}
        caption={`n = ${joinedData.length.toLocaleString('pt-BR')} pares região-dia · Período: ${periodLabel} · Fonte: Estações INMET (dias UTC 00–23h).`}
        howToRead="Cada caixa mostra a mediana (traço central), o intervalo interquartil (25%–75%) e os extremos mínimo e máximo. O tamanho amostral n aparece junto ao rótulo de cada massa."
        method="Médias diárias por macrorregião calculadas sobre estações INMET no dia UTC (00–23h), agrupadas pela massa_de_ar_final do mesmo dia e região. Nota sobre pressão: a média regional utiliza a pressão atmosférica na altitude das estações (não reduzida ao nível do mar), portanto seus valores dependem da elevação média da macrorregião."
      >
        <div className="responsive-grid-three-kpis">
          {[
            { title: 'Temperatura média (°C)', option: boxPlotOptions.temp },
            { title: 'Umidade relativa (%)', option: boxPlotOptions.humidity },
            { title: 'Pressão atmosférica (hPa)', option: boxPlotOptions.pressure }
          ].map((panel) => (
            <div key={panel.title} style={{ background: 'var(--paper)', borderRadius: '6px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--ink)' }}>{panel.title}</div>
              <EChart
                option={panel.option}
                theme={theme}
                height={270}
                onChartReady={(c) => { boxChartsRef.current[panel.title] = c }}
                ariaLabel={`Box plot de ${panel.title} por massa de ar`}
              />
            </div>
          ))}
        </div>
      </FigureFrame>

      {/* Série temporal dividida em 2 painéis */}
      <FigureFrame
        title={`Como temperatura, umidade e precipitação respondem às massas de ar em ${getDomainLabel(effectiveRegion)}?`}
        exportSpec={{
          description: `serie_temporal_${effectiveRegion}`,
          usesInmet: true,
          massesPresent: activeMasses,
          getCharts: () =>
            [
              timelineChartsRef.current.tempHum ? { chart: timelineChartsRef.current.tempHum, label: 'Temperatura (°C) e Umidade (%)', width: 880, height: 280 } : null,
              timelineChartsRef.current.prec ? { chart: timelineChartsRef.current.prec, label: 'Precipitação diária (mm)', width: 880, height: 200 } : null
            ].filter(Boolean),
          csvHeaders: boxCsvHeaders,
          csvRows: timelineCsvRows
        }}
        caption={`n = ${timelineOptions.nRows.toLocaleString('pt-BR')} dias em ${getDomainLabel(effectiveRegion)} · Período: ${periodLabel} · Fonte: INMET (UTC 00–23h) + ClimaWeb.`}
        howToRead="As faixas verticais coloridas no fundo indicam qual massa de ar predominava em cada sequência de dias. O painel superior mostra temperatura (°C) e umidade (%); o inferior mostra a precipitação diária (mm)."
        method="Junção exata por (data UTC, domínio climático). Precipitação diária corresponde à média entre as estações do domínio da soma diária (00–23h UTC) em mm."
        headerRight={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label htmlFor="inmet-region-select" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>Domínio:</label>
            <select
              id="inmet-region-select"
              value={effectiveRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="premium-select"
              style={{ minWidth: '180px' }}
            >
              {availableRegions.map((r) => (
                <option key={r} value={r}>{getDomainLabel(r)}</option>
              ))}
            </select>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {timelineOptions.tempHumOption && (
            <EChart
              option={timelineOptions.tempHumOption}
              theme={theme}
              height={260}
              onChartReady={(c) => { timelineChartsRef.current.tempHum = c }}
              ariaLabel={`Série temporal de temperatura e umidade na região ${effectiveRegion}`}
            />
          )}
          {timelineOptions.precOption && (
            <EChart
              option={timelineOptions.precOption}
              theme={theme}
              height={180}
              onChartReady={(c) => { timelineChartsRef.current.prec = c }}
              ariaLabel={`Série temporal de precipitação na região ${effectiveRegion}`}
            />
          )}
        </div>
      </FigureFrame>

      {/* Tabela resumo com Mediana (AIQ) e n */}
      <FigureFrame
        title="Quais as medianas e intervalos interquartis (AIQ) das variáveis INMET por massa de ar?"
        exportSpec={{
          description: 'resumo_medianas_aiq_inmet',
          usesInmet: true,
          massesPresent: activeMasses,
          csvHeaders: summaryCsvHeaders,
          csvRows: summaryCsvRows
        }}
        caption={`n = ${joinedData.length.toLocaleString('pt-BR')} pares região-dia · Período: ${periodLabel} · Valores exibidos como Mediana (AIQ).`}
        howToRead="Para variáveis assimétricas como chuva e vento, a mediana e a amplitude interquartil (AIQ = Q3 − Q1) representam melhor o comportamento típico do que a média."
        method="Mediana e AIQ calculados sobre os dias válidos de cada massa de ar (dias INMET UTC 00–23h). Vento dominante calculado por média vetorial circular (seno/cosseno ponderado pela velocidade)."
      >
        <div className="premium-table-wrapper">
          <table className="premium-table">
            <thead>
              <tr>
                <th>Massa de Ar</th>
                <th className="num">n (dias)</th>
                <th className="num">Temp. °C — Med (AIQ)</th>
                <th className="num">Umidade % — Med (AIQ)</th>
                <th className="num">Pressão hPa — Med (AIQ)</th>
                <th className="num">Precip. mm — Med (AIQ)</th>
                <th className="num">Vel. Vento m/s — Med (AIQ)</th>
                <th>Vento Dom. (vetorial)</th>
              </tr>
            </thead>
            <tbody>
              {summaryRows.map((row) => (
                <tr key={row.mass}>
                  <td><MassBadge mass={row.mass} bold /></td>
                  <td className="num">{row.days.toLocaleString('pt-BR')}</td>
                  <td className="num">{fmtMedIqr(row.tMed, 1)}</td>
                  <td className="num">{fmtMedIqr(row.urMed, 1)}</td>
                  <td className="num">{fmtMedIqr(row.pMed, 1)}</td>
                  <td className="num">{fmtMedIqr(row.prec, 2)}</td>
                  <td className="num">{fmtMedIqr(row.vVel, 2)}</td>
                  <td className="tabular-nums" style={{ fontWeight: 500 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <WindBarbMini windDirDeg={row.vecDeg} windSpeedMs={row.vVel.median} size={20} />
                      <span>{row.dominantWind}{row.vecDeg !== null ? ` (${fmt(row.vecDeg, 0)}°)` : ''}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </FigureFrame>
    </div>
  )
}
