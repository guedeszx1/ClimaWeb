import { useEffect, useMemo, useRef, useState } from 'react'
import EChart from '../charts/EChart'
import { FONT_MONO } from '../charts/chartTheme'
import BrazilMap from './BrazilMap'
import FigureFrame from './FigureFrame'
import GlossaryTerm from './GlossaryTerm'
import { GLOSSARIO, normalizeMass } from '../constants/glossario'
import { getDomainLabel, getDomainShortLabel, MENDONCA_CITATION, MENDONCA_DATA_NOTE } from '../domain/climaticDomains'
import { getMassHex, getPlotTheme } from '../constants/themeTokens'
import { fetchInmetRegiaoDiario } from '../services/inmetService'
import { fmtInt, fmtNum, fmtPct } from '../utils/format'
import { escapeHtml } from '../utils/escapeHtml'

const meanValid = (arr) => {
  const valid = arr.filter((v) => typeof v === 'number' && !Number.isNaN(v))
  return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null
}

const circularMean = (rows) => {
  let s = 0
  let c = 0
  let n = 0
  rows.forEach((r) => {
    if (typeof r.v_dir !== 'number' || Number.isNaN(r.v_dir)) return
    const w = typeof r.v_vel === 'number' && r.v_vel > 0 ? r.v_vel : 1
    const rad = (r.v_dir * Math.PI) / 180
    s += Math.sin(rad) * w
    c += Math.cos(rad) * w
    n++
  })
  if (!n || (Math.abs(s) < 1e-9 && Math.abs(c) < 1e-9)) return null
  return ((Math.atan2(s, c) * 180) / Math.PI + 360) % 360
}

export default function SpatialPanel({ filteredData = [], theme = 'light' }) {
  const plotTheme = useMemo(() => getPlotTheme(theme), [theme])
  const [inmetRecords, setInmetRecords] = useState([])
  const mapRef = useRef(null)
  const shareChartRef = useRef(null)
  const countChartRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    fetchInmetRegiaoDiario()
      .then((res) => {
        if (!cancelled) setInmetRecords(res.records || [])
      })
      .catch(() => {
        if (!cancelled) setInmetRecords([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  const periodLabel = useMemo(() => {
    const dates = filteredData.map((d) => d.data_exibicao).filter(Boolean).sort()
    if (!dates.length) return 'sem período'
    return `${dates[0]} a ${dates[dates.length - 1]}`
  }, [filteredData])

  const { spatialRegionMap, regionShares, tiedRegions } = useMemo(() => {
    const regionMasses = {}
    filteredData.forEach((item) => {
      const reg = item.regiao
      const mass = normalizeMass(item.massa_de_ar_final)
      if (!reg) return
      if (!regionMasses[reg]) regionMasses[reg] = {}
      regionMasses[reg][mass] = (regionMasses[reg][mass] || 0) + 1
    })

    const modeMap = {}
    const ties = []
    const shares = Object.entries(regionMasses)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([reg, counts]) => {
        const total = Object.values(counts).reduce((a, b) => a + b, 0)
        const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
        const topCount = sorted[0]?.[1] || 0
        const tiedTop = sorted.filter(([, c]) => c === topCount).map(([m]) => m)
        if (tiedTop.length > 1) ties.push(`${reg} (${tiedTop.join(' = ')})`)
        modeMap[reg] = sorted[0]?.[0] || 'Não Informada'

        const pctByMass = {}
        Object.keys(GLOSSARIO).forEach((m) => {
          pctByMass[m] = total > 0 ? ((counts[m] || 0) / total) * 100 : 0
        })
        return { reg, total, counts, pctByMass }
      })

    return { spatialRegionMap: modeMap, regionShares: shares, tiedRegions: ties }
  }, [filteredData])

  const regionGlyphs = useMemo(() => {
    const inmetMap = new Map()
    inmetRecords.forEach((rec) => {
      if (rec.data && rec.regiao) inmetMap.set(`${rec.data}::${rec.regiao}`, rec)
    })

    const byRegion = {}
    filteredData.forEach((item) => {
      if (!item.regiao) return
      if (!byRegion[item.regiao]) byRegion[item.regiao] = []
      const st = inmetMap.get(`${item.data_exibicao}::${item.regiao}`)
      if (st) byRegion[item.regiao].push(st)
    })

    const out = {}
    Object.keys(spatialRegionMap).forEach((reg) => {
      const rows = byRegion[reg] || []
      out[reg] = {
        mass: spatialRegionMap[reg],
        windDirDeg: circularMean(rows),
        windSpeedMs: meanValid(rows.map((r) => r.v_vel)),
        tempC: meanValid(rows.map((r) => r.t_med)),
        pressureHpa: meanValid(rows.map((r) => r.p_med)),
        humidityPct: meanValid(rows.map((r) => r.ur_med)),
        precipMm: meanValid(rows.map((r) => r.prec))
      }
    })
    return out
  }, [filteredData, inmetRecords, spatialRegionMap])

  const shareOption = useMemo(() => {
    const regions = regionShares.map((r) => `${getDomainShortLabel(r.reg)} (n=${fmtInt(r.total)})`)
    const activeMassKeys = Object.keys(GLOSSARIO).filter((mass) =>
      regionShares.some((r) => (r.counts[mass] || 0) > 0)
    )

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (val) => fmtPct(Number(val), 1)
      },
      legend: {
        bottom: 0,
        type: 'scroll',
        textStyle: { color: plotTheme.text, fontSize: 12 }
      },
      grid: { left: 10, right: 16, top: 8, bottom: 48, containLabel: true },
      xAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, formatter: (v) => `${fmtInt(v)}%` },
        splitLine: { lineStyle: { color: plotTheme.grid } }
      },
      yAxis: {
        type: 'category',
        data: regions,
        axisLabel: { fontFamily: FONT_MONO, color: plotTheme.text, fontSize: 11 },
        axisLine: { lineStyle: { color: plotTheme.grid } }
      },
      series: activeMassKeys.map((mass) => ({
        name: mass,
        type: 'bar',
        stack: 'total',
        barMaxWidth: 22,
        itemStyle: { color: getMassHex(mass) },
        data: regionShares.map((r) => Number(r.pctByMass[mass].toFixed(1)))
      }))
    }
  }, [regionShares, plotTheme])

  const barChartSpatialData = useMemo(() => {
    const counts = {}
    Object.keys(GLOSSARIO).forEach((m) => {
      counts[m] = 0
    })

    filteredData.forEach((item) => {
      const mass = normalizeMass(item.massa_de_ar_final)
      counts[mass]++
    })

    const total = filteredData.length || 1
    return Object.entries(counts)
      .map(([mass, count]) => ({
        name: mass,
        Dias: count,
        pct: (count / total) * 100,
        fill: getMassHex(mass)
      }))
      .filter((item) => item.Dias > 0)
      .sort((a, b) => a.Dias - b.Dias)
  }, [filteredData])

  const countOption = useMemo(() => ({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const p = params?.[0]
        if (!p) return ''
        const row = barChartSpatialData[p.dataIndex]
        return `${escapeHtml(row.name)}: <strong>${fmtInt(row.Dias)}</strong> registros região-dia (${fmtPct(row.pct, 1)})`
      }
    },
    grid: { left: 10, right: 112, top: 8, bottom: 36, containLabel: true },
    xAxis: {
      type: 'value',
      name: 'Registros região-dia',
      nameLocation: 'middle',
      nameGap: 24,
      nameTextStyle: { color: plotTheme.muted, fontSize: 11 },
      axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, formatter: (v) => fmtInt(v) },
      splitLine: { lineStyle: { color: plotTheme.grid } }
    },
    yAxis: {
      type: 'category',
      data: barChartSpatialData.map((d) => d.name),
      axisLabel: { fontFamily: FONT_MONO, color: plotTheme.text, fontSize: 12 },
      axisLine: { lineStyle: { color: plotTheme.grid } }
    },
    series: [{
      type: 'bar',
      barMaxWidth: 22,
      data: barChartSpatialData.map((d) => ({
        value: d.Dias,
        itemStyle: { color: d.fill }
      })),
      label: {
        show: true,
        position: 'right',
        fontFamily: FONT_MONO,
        fontSize: 11,
        color: plotTheme.text,
        formatter: (p) => {
          const row = barChartSpatialData[p.dataIndex]
          return row ? `${fmtInt(row.Dias)} (${fmtNum(row.pct, 1)}%)` : ''
        }
      }
    }]
  }), [barChartSpatialData, plotTheme])

  const shareCsvRows = useMemo(
    () =>
      regionShares.map((r) => {
        const row = { regiao: r.reg, macrotipo: getDomainLabel(r.reg), total_registros: r.total }
        Object.keys(GLOSSARIO).forEach((m) => {
          row[`pct_${m}`] = Number((r.pctByMass[m] || 0).toFixed(2))
        })
        return row
      }),
    [regionShares]
  )

  const shareCsvHeaders = useMemo(
    () => [
      { key: 'regiao', label: 'regiao' },
      { key: 'macrotipo', label: 'macrotipo' },
      { key: 'total_registros', label: 'total_registros_regiao_dia' },
      ...Object.keys(GLOSSARIO).map((m) => ({ key: `pct_${m}`, label: `${m}_pct` }))
    ],
    []
  )

  const countCsvHeaders = useMemo(
    () => [
      { key: 'name', label: 'massa_de_ar' },
      { key: 'Dias', label: 'registros_regiao_dia' },
      { key: 'pct', label: 'participacao_pct', format: (v) => Number(v.toFixed(2)) }
    ],
    []
  )

  return (
    <div className="cw-stack-lg">
      <FigureFrame
        title="Qual massa de ar predomina e como se reparte a atuação em cada domínio climático?"
        exportSpec={{
          description: 'predominancia_regional',
          onPng: () => mapRef.current?.exportPng(),
          getCharts: () => (shareChartRef.current ? [{ chart: shareChartRef.current }] : []),
          hasSvg: true,
          csvHeaders: shareCsvHeaders,
          csvRows: shareCsvRows
        }}
        caption={
          <>
            n = {fmtInt(filteredData.length)} <GlossaryTerm term="região-dia">registros região-dia</GlossaryTerm> · Período: {periodLabel} · Fonte: ClimaWeb / LCGEA-UnB.
            {tiedRegions.length > 0 && (
              <span style={{ color: 'var(--warning)', marginLeft: '8px' }}>
                Empate na moda: {tiedRegions.join('; ')}.
              </span>
            )}
          </>
        }
        howToRead="À esquerda, cada domínio climático é colorido pela massa mais frequente no recorte, com um glifo sinótico resumindo vento, temperatura, pressão, umidade e precipitação médios (passe o cursor ou toque para decodificar). À direita, as barras somam 100% em cada domínio."
        method={`Agregação por domínio climático (mapeamento 1:1 com massa_de_ar_final; ausentes em Não Informada). Classificação climática: ${MENDONCA_CITATION} ${MENDONCA_DATA_NOTE} Barbelas seguem a convenção OMM para o Hemisfério Sul.`}
      >
        <div className="responsive-grid-two-cols" style={{ alignItems: 'start' }}>
          <BrazilMap
            ref={mapRef}
            embedded={true}
            regionMassMap={spatialRegionMap}
            regionGlyphs={regionGlyphs}
            title="Predominância Regional"
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--ink)' }}>
              Participação relativa (%) por macrorregião
            </div>
            <EChart
              option={shareOption}
              theme={theme}
              height={Math.max(190, regionShares.length * 36 + 70)}
              onChartReady={(c) => { shareChartRef.current = c }}
              ariaLabel="Participação relativa percentual das massas de ar por macrorregião"
              summary={`Distribuição percentual em ${regionShares.length} macrorregiões sobre ${fmtInt(filteredData.length)} registros.`}
            />
          </div>
        </div>
      </FigureFrame>

      <FigureFrame
        title="Quantos registros região-dia cada massa de ar acumula no recorte?"
        exportSpec={{
          description: 'contagem_por_massa',
          getCharts: () => (countChartRef.current ? [{ chart: countChartRef.current }] : []),
          hasSvg: true,
          massesPresent: barChartSpatialData.map((d) => d.name),
          csvHeaders: countCsvHeaders,
          csvRows: barChartSpatialData
        }}
        caption={`n = ${fmtInt(filteredData.length)} registros região-dia · Período: ${periodLabel} · Fonte: ClimaWeb / LCGEA-UnB.`}
        howToRead="Comprimento das barras indica o total de registros região-dia em que cada massa de ar esteve ativa, acompanhado do percentual sobre o total filtrado."
        method="Contagem simples de linhas em clima_registros agrupadas por massa_de_ar_final normalizada; o denominador do percentual é o total de registros do recorte ativo."
      >
        <EChart
          option={countOption}
          theme={theme}
          height={Math.max(150, barChartSpatialData.length * 36 + 52)}
          onChartReady={(c) => { countChartRef.current = c }}
          ariaLabel="Contagem de registros região-dia por massa de ar"
          summary={`Total de ${fmtInt(filteredData.length)} registros distribuídos entre ${barChartSpatialData.length} categorias de massa de ar.`}
        />
      </FigureFrame>
    </div>
  )
}
