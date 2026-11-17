import { useMemo, useRef } from 'react'
import EChart from '../charts/EChart'
import { FONT_MONO } from '../charts/chartTheme'
import FigureFrame from './FigureFrame'
import { GLOSSARIO, normalizeMass } from '../constants/glossario'
import { getMassHex, getPlotTheme } from '../constants/themeTokens'
import { fmtInt, fmtNum, fmtPct } from '../utils/format'
import { escapeHtml } from '../utils/escapeHtml'

const MONTH_NAMES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
]

export default function ClimaCharts({ filteredData = [], theme = 'light' }) {
  const plotTheme = useMemo(() => getPlotTheme(theme), [theme])
  const areaChartRef = useRef(null)
  const seasonChartRef = useRef(null)

  const { periodLabel, yearSpanCount } = useMemo(() => {
    const dates = filteredData.map((d) => d.data_exibicao).filter(Boolean).sort()
    const years = new Set()
    dates.forEach((d) => {
      const y = new Date(d).getUTCFullYear()
      if (y && !Number.isNaN(y)) years.add(y)
    })
    return {
      periodLabel: dates.length ? `${dates[0]} a ${dates[dates.length - 1]}` : 'sem período',
      yearSpanCount: Math.max(1, years.size)
    }
  }, [filteredData])

  // 1. Monthly normalized % area chart
  const areaChartData = useMemo(() => {
    if (!filteredData.length) return []

    const groups = {}
    filteredData.forEach((item) => {
      if (!item.data_exibicao) return
      const date = new Date(item.data_exibicao)
      if (isNaN(date.getTime())) return

      const year = date.getUTCFullYear()
      const month = String(date.getUTCMonth() + 1).padStart(2, '0')
      const key = `${year}-${month}`
      const mass = normalizeMass(item.massa_de_ar_final)

      if (!groups[key]) {
        groups[key] = { name: key, total: 0 }
        Object.keys(GLOSSARIO).forEach((m) => {
          groups[key][m] = 0
        })
      }
      groups[key][mass]++
      groups[key].total++
    })

    return Object.values(groups)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((g) => {
        const pctRow = { name: g.name, total: g.total }
        Object.keys(GLOSSARIO).forEach((m) => {
          pctRow[m] = g.total > 0 ? Number(((g[m] / g.total) * 100).toFixed(1)) : 0
        })
        return pctRow
      })
  }, [filteredData])

  const areaOption = useMemo(() => {
    const activeMasses = Object.keys(GLOSSARIO).filter((mass) =>
      areaChartData.some((d) => d[mass] > 0)
    )
    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          if (!params?.length) return ''
          const idx = params[0].dataIndex
          const row = areaChartData[idx]
          const lines = params.map((p) => `${p.marker} ${escapeHtml(p.seriesName)}: <strong>${fmtPct(Number(p.value), 1)}</strong>`)
          return `<div><strong>${escapeHtml(row.name)}</strong> (n=${fmtInt(row.total)})<br/>${lines.join('<br/>')}</div>`
        }
      },
      legend: {
        bottom: 0,
        type: 'scroll',
        textStyle: { color: plotTheme.text, fontSize: 12 }
      },
      grid: { left: 10, right: 16, top: 14, bottom: 52, containLabel: true },
      dataZoom: [{ type: 'inside' }],
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: areaChartData.map((d) => d.name),
        axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, fontSize: 11 },
        axisLine: { lineStyle: { color: plotTheme.grid } }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, formatter: (v) => `${fmtInt(v)}%` },
        splitLine: { lineStyle: { color: plotTheme.grid } }
      },
      series: activeMasses.map((mass) => ({
        name: mass,
        type: 'line',
        stack: 'total',
        symbol: 'none',
        lineStyle: { width: 1, color: getMassHex(mass) },
        itemStyle: { color: getMassHex(mass) },
        areaStyle: { opacity: 0.85, color: getMassHex(mass) },
        data: areaChartData.map((d) => d[mass])
      }))
    }
  }, [areaChartData, plotTheme])

  // 2. Season proportions normalized to %
  const barChartData = useMemo(() => {
    const seasons = ['Verão', 'Outono', 'Inverno', 'Primavera']
    const result = seasons.map((season) => {
      const obj = { name: season, total: 0 }
      Object.keys(GLOSSARIO).forEach((m) => {
        obj[m] = 0
      })
      return obj
    })

    filteredData.forEach((item) => {
      const seasonIdx = seasons.indexOf(item.estacao)
      if (seasonIdx !== -1) {
        const mass = normalizeMass(item.massa_de_ar_final)
        result[seasonIdx][mass]++
        result[seasonIdx].total++
      }
    })

    return result.map((row) => {
      const pctRow = { name: row.name, label: `${row.name} (n=${fmtInt(row.total)})`, total: row.total }
      Object.keys(GLOSSARIO).forEach((m) => {
        pctRow[m] = row.total > 0 ? Number(((row[m] / row.total) * 100).toFixed(1)) : 0
      })
      return pctRow
    })
  }, [filteredData])

  const seasonOption = useMemo(() => {
    const activeMasses = Object.keys(GLOSSARIO).filter((mass) =>
      barChartData.some((d) => d[mass] > 0)
    )
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (val) => `${Number(val).toFixed(1)}%`
      },
      legend: {
        bottom: 0,
        type: 'scroll',
        textStyle: { color: plotTheme.text, fontSize: 12 }
      },
      grid: { left: 10, right: 12, top: 14, bottom: 52, containLabel: true },
      xAxis: {
        type: 'category',
        data: barChartData.map((d) => d.label),
        axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, fontSize: 11, interval: 0, rotate: 12 },
        axisLine: { lineStyle: { color: plotTheme.grid } }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { fontFamily: FONT_MONO, color: plotTheme.muted, formatter: (v) => `${fmtInt(v)}%` },
        splitLine: { lineStyle: { color: plotTheme.grid } }
      },
      series: activeMasses.map((mass) => ({
        name: mass,
        type: 'bar',
        stack: 'total',
        barMaxWidth: 24,
        itemStyle: { color: getMassHex(mass) },
        data: barChartData.map((d) => d[mass])
      }))
    }
  }, [barChartData, plotTheme])

  // 3. Heatmap: mean days per year per month
  const heatmapData = useMemo(() => {
    const matrix = {}
    Object.keys(GLOSSARIO).forEach((mass) => {
      matrix[mass] = Array(12).fill(0)
    })

    filteredData.forEach((item) => {
      if (!item.data_exibicao) return
      const date = new Date(item.data_exibicao)
      if (isNaN(date.getTime())) return

      const monthZeroIndexed = date.getUTCMonth()
      const mass = normalizeMass(item.massa_de_ar_final)
      matrix[mass][monthZeroIndexed]++
    })

    const meanMatrix = {}
    let maxVal = 0
    Object.entries(matrix).forEach(([mass, months]) => {
      meanMatrix[mass] = months.map((count) => {
        const avg = count / yearSpanCount
        if (avg > maxVal) maxVal = avg
        return avg
      })
    })

    return { matrix: meanMatrix, rawMatrix: matrix, maxVal }
  }, [filteredData, yearSpanCount])

  const massKeys = useMemo(() => Object.keys(GLOSSARIO), [])

  const areaCsvHeaders = useMemo(
    () => [
      { key: 'month', label: 'mes_iso' },
      ...massKeys.map((m) => ({ key: m, label: `${m}_pct` }))
    ],
    [massKeys]
  )

  const seasonCsvHeaders = useMemo(
    () => [
      { key: 'name', label: 'estacao' },
      { key: 'total', label: 'n_registros' },
      ...massKeys.map((m) => ({ key: m, label: `${m}_pct` }))
    ],
    [massKeys]
  )

  const heatmapCsvRows = useMemo(
    () =>
      Object.entries(heatmapData.matrix).map(([mass, months]) => {
        const row = { massa: mass }
        MONTH_NAMES_PT.forEach((mName, idx) => {
          row[mName] = Number((months[idx] || 0).toFixed(2))
        })
        return row
      }),
    [heatmapData]
  )

  const heatmapCsvHeaders = useMemo(
    () => [
      { key: 'massa', label: 'massa_de_ar' },
      ...MONTH_NAMES_PT.map((mName) => ({ key: mName, label: `${mName}_media_dias_ano` }))
    ],
    []
  )

  const activeAreaMasses = useMemo(
    () => massKeys.filter((m) => areaChartData.some((d) => d[m] > 0)),
    [massKeys, areaChartData]
  )

  const activeSeasonMasses = useMemo(
    () => massKeys.filter((m) => barChartData.some((d) => d[m] > 0)),
    [massKeys, barChartData]
  )

  return (
    <div className="cw-stack-lg">
      <FigureFrame
        title="Qual a participação mensal (%) de cada massa de ar ao longo da série?"
        exportSpec={{
          description: 'evolucao_mensal_massas',
          getCharts: () => (areaChartRef.current ? [{ chart: areaChartRef.current }] : []),
          hasSvg: true,
          massesPresent: activeAreaMasses,
          csvHeaders: areaCsvHeaders,
          csvRows: areaChartData
        }}
        caption={`n = ${fmtInt(filteredData.length)} registros região-dia · Período: ${periodLabel} · Fonte: ClimaWeb / LCGEA-UnB.`}
        howToRead="Cada fatia vertical representa 100% dos registros daquele mês. Faixas mais altas indicam maior domínio relativo da respectiva massa de ar."
        method="Contagem mensal dividida pelo total de registros região-dia do próprio mês (normalização 0–100%). Meses sem registros não são interpolados."
      >
        {areaChartData.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.875rem' }}>Sem dados suficientes para gerar a evolução mensal.</p>
        ) : (
          <EChart
            option={areaOption}
            theme={theme}
            height={360}
            onChartReady={(c) => { areaChartRef.current = c }}
            ariaLabel="Evolução mensal percentual das massas de ar"
            summary={`Série mensal normalizada de ${areaChartData.length} meses.`}
          />
        )}
      </FigureFrame>

      <div className="responsive-grid-equal-cols">
        <FigureFrame
          title="Como as massas de ar se distribuem proporcionalmente por estação do ano?"
          exportSpec={{
            description: 'distribuicao_estacao_ano',
            getCharts: () => (seasonChartRef.current ? [{ chart: seasonChartRef.current }] : []),
            hasSvg: true,
            massesPresent: activeSeasonMasses,
            csvHeaders: seasonCsvHeaders,
            csvRows: barChartData
          }}
          caption={`n = ${fmtInt(filteredData.length)} registros · Período: ${periodLabel}.`}
          howToRead="Compara a composição relativa (%) das massas de ar em cada estação astronômica. Todas as barras somam 100%, evitando distorção por estações com mais dias amostrados."
          method="Proporção calculada dentro de cada estação (contagem da massa / total n da estação × 100)."
        >
          <EChart
            option={seasonOption}
            theme={theme}
            height={340}
            onChartReady={(c) => { seasonChartRef.current = c }}
            ariaLabel="Distribuição percentual das massas de ar por estação do ano"
            summary="Comparação proporcional das quatro estações do ano."
          />
        </FigureFrame>

        <FigureFrame
          title="Quantos dias por ano, em média, cada massa atua em cada mês?"
          exportSpec={{
            description: 'matriz_sazonal_media_anual',
            massesPresent: Object.keys(heatmapData.matrix),
            csvHeaders: heatmapCsvHeaders,
            csvRows: heatmapCsvRows
          }}
          caption={`Média anual sobre ${yearSpanCount} ${yearSpanCount === 1 ? 'ano' : 'anos'} distintos · Período: ${periodLabel}.`}
          howToRead="Células mais intensas indicam meses em que a massa ocorre com maior frequência média anual. Passe o cursor ou toque na célula para ver o total acumulado."
          method={`Total de ocorrências região-dia no mês dividido pelo número de anos distintos presentes no recorte (${yearSpanCount}).`}
        >
          <div className="premium-table-wrapper">
            <table className="premium-table" style={{ fontSize: '0.8125rem' }}>
              <thead>
                <tr>
                  <th>Massa</th>
                  {MONTH_NAMES_PT.map((m) => (
                    <th key={m} style={{ textAlign: 'center', padding: '8px 4px' }}>
                      {m.substring(0, 3)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(heatmapData.matrix).map(([mass, months]) => (
                  <tr key={mass}>
                    <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: getMassHex(mass), display: 'inline-block' }} />
                        {mass}
                      </span>
                    </td>
                    {months.map((avgVal, idx) => {
                      const rawCount = heatmapData.rawMatrix[mass][idx]
                      const ratio = heatmapData.maxVal > 0 ? avgVal / heatmapData.maxVal : 0
                      const alpha = avgVal > 0 ? Math.min(0.65, ratio * 0.55 + 0.1) : 0
                      return (
                        <td
                          key={idx}
                          className="num"
                          title={`${GLOSSARIO[mass].nome}: ${fmtNum(avgVal, 1)} reg./ano (${fmtInt(rawCount)} acumulados em ${MONTH_NAMES_PT[idx]})`}
                          style={{
                            textAlign: 'center',
                            padding: '8px 4px',
                            backgroundColor: avgVal > 0
                              ? (theme === 'dark' ? `rgba(111, 168, 232, ${alpha})` : `rgba(27, 95, 170, ${alpha})`)
                              : 'transparent',
                            color: avgVal > 0 ? 'var(--ink)' : 'var(--ink-muted)',
                            fontWeight: avgVal > 0 ? 600 : 400
                          }}
                        >
                          {avgVal > 0 ? fmtNum(avgVal, 1) : '0'}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </FigureFrame>
      </div>
    </div>
  )
}
