import { getMassHex } from '../../constants/themeTokens'
import { GLOSSARIO, normalizeMass } from '../../constants/glossario'
import { FONT_MONO, FONT_SANS, buildChartTheme } from '../../charts/chartTheme'
import { fmtInt, fmtNum } from '../../utils/format'
import {
  MONTH_NAMES_PT,
  MONTH_SHORT_PT,
  PANELS_CONFIG,
  formatDateBr,
  getWindSectorColor
} from './ritmicaConstants'

function truncateText(str, maxLen = 65) {
  if (!str) return ''
  return str.length > maxLen ? `${str.slice(0, maxLen - 1)}…` : str
}

function buildMonthLines(dates, gridColor) {
  if (!dates.length) return { separatorLines: [], monthMidLabels: new Map() }

  const monthBuckets = new Map()
  dates.forEach((d, idx) => {
    const ym = d.slice(0, 7)
    if (!monthBuckets.has(ym)) monthBuckets.set(ym, [])
    monthBuckets.get(ym).push({ d, idx })
  })

  const entries = [...monthBuckets.entries()]
  const useShort = entries.length <= 2 || dates.length < 45
  const separatorLines = []
  const monthMidLabels = new Map()

  entries.forEach(([ym, items], mIdx) => {
    const first = items[0]
    const mid = items[Math.floor(items.length / 2)]
    const monthIdx = Number(ym.slice(5, 7)) - 1
    const monthName = (useShort ? MONTH_SHORT_PT : MONTH_NAMES_PT)[monthIdx] || ym

    if (mIdx > 0) {
      separatorLines.push({
        xAxis: first.idx,
        lineStyle: { color: gridColor, width: 1.2, type: 'dashed' },
        label: { show: false }
      })
    }

    if (items.length >= 6 || entries.length <= 3) {
      monthMidLabels.set(mid.idx, monthName)
    }
  })

  return { separatorLines, monthMidLabels }
}

function renderStripItem(params, api) {
  const xIdx = api.value(0)
  const start = api.coord([xIdx - 0.5, 1])
  const end = api.coord([xIdx + 0.5, 0])
  const width = Math.max(1, end[0] - start[0] + 0.5)
  const height = Math.max(1, end[1] - start[1])

  return {
    type: 'rect',
    shape: {
      x: start[0],
      y: start[1],
      width,
      height
    },
    style: {
      fill: api.visual('color')
    }
  }
}

export function buildRitmicaEChartOption({
  series = [],
  enabledPanels = {},
  theme = 'light',
  isMobile = false,
  includeDataZoom = true,
  targetHeight = null,
  highlightedPanels = []
}) {
  const { tokens } = buildChartTheme(theme)
  const isDark = theme === 'dark'

  const activePanels = PANELS_CONFIG.filter((p) => enabledPanels[p.id] !== false)
  if (activePanels.length === 0 || series.length === 0) {
    return { option: null, height: 320 }
  }

  const dates = series.map((d) => d.data)
  const topPad = 28
  const bottomPad = includeDataZoom ? 68 : 28
  const gapPx = targetHeight && targetHeight < 500 ? 8 : 12
  const totalWeight = activePanels.reduce((acc, p) => acc + p.weight, 0)
  const defaultUnitPx = isMobile ? 74 : 92
  const totalHeight = targetHeight
    ? targetHeight
    : Math.max(380, topPad + bottomPad + Math.round(totalWeight * defaultUnitPx) + gapPx * Math.max(0, activePanels.length - 1))
  const availableContentPx = Math.max(200, totalHeight - topPad - bottomPad - gapPx * Math.max(0, activePanels.length - 1))
  const baseUnitPx = availableContentPx / totalWeight

  const grids = []
  const xAxes = []
  const yAxes = []
  const chartSeries = []

  const { separatorLines, monthMidLabels } = buildMonthLines(dates, tokens.ruleStrong)

  let cursorY = topPad
  const gridLeft = isMobile ? 66 : 86
  const gridRight = isMobile ? 12 : 18

  const highlightSet = new Set(Array.isArray(highlightedPanels) ? highlightedPanels : [])
  const hasHighlight = highlightSet.size > 0

  activePanels.forEach((panel, idx) => {
    const panelH = Math.round(panel.weight * baseUnitPx)
    const isLast = idx === activePanels.length - 1
    const isHighlighted = hasHighlight && highlightSet.has(panel.id)

    grids.push({
      left: gridLeft,
      right: gridRight,
      top: cursorY,
      height: panelH,
      show: true,
      borderColor: isHighlighted ? tokens.accent : tokens.ruleStrong,
      borderWidth: isHighlighted ? 2.5 : 1,
      backgroundColor: isHighlighted
        ? isDark
          ? 'rgba(111, 168, 232, 0.08)'
          : 'rgba(27, 95, 170, 0.05)'
        : 'transparent'
    })
    cursorY += panelH + gapPx

    xAxes.push({
      type: 'category',
      gridIndex: idx,
      data: dates,
      boundaryGap: panel.id === 'prec' || panel.id === 'dir' || panel.id === 'massa',
      axisLine: { show: true, lineStyle: { color: tokens.ruleStrong } },
      axisTick: { show: isLast, lineStyle: { color: tokens.ruleStrong } },
      axisLabel: {
        show: isLast,
        fontFamily: FONT_MONO,
        fontSize: isMobile ? 10 : 10.5,
        color: tokens.muted,
        formatter: (val) => (val && val.length >= 10 ? `${val.slice(8, 10)}/${val.slice(5, 7)}` : val)
      },
      splitLine: { show: false },
      axisPointer: {
        show: true,
        lineStyle: { color: tokens.accent, width: 1, type: 'dashed' }
      }
    })

    const yAxisBase = {
      type: 'value',
      gridIndex: idx,
      nameLocation: 'middle',
      nameGap: isMobile ? 36 : 48,
      nameTextStyle: {
        fontFamily: FONT_SANS,
        fontSize: isMobile ? 9.5 : 10.5,
        fontWeight: 600,
        color: tokens.ink
      },
      axisLine: { show: true, lineStyle: { color: tokens.ruleStrong } },
      axisTick: { show: false },
      splitLine: { show: true, lineStyle: { color: tokens.rule, width: 0.7 } },
      axisLabel: {
        fontFamily: FONT_MONO,
        fontSize: isMobile ? 9.5 : 10,
        color: tokens.muted,
        formatter: (val) => fmtNum(val, Math.abs(val % 1) > 1e-6 ? 1 : 0)
      }
    }

    const commonMarkLine = {
      silent: true,
      symbol: ['none', 'none'],
      animation: false,
      data: separatorLines
    }

    if (panel.id === 'temp') {
      yAxes.push({ ...yAxisBase, name: isMobile ? '°C' : 'Temp. (°C)', scale: true })
      chartSeries.push(
        {
          name: 'Temp. Máx',
          type: 'line',
          xAxisIndex: idx,
          yAxisIndex: idx,
          data: series.map((d) => d.t_max),
          showSymbol: false,
          connectNulls: false,
          lineStyle: { color: '#DC2626', width: 1.7 },
          itemStyle: { color: '#DC2626' },
          markLine: commonMarkLine
        },
        {
          name: 'Temp. Méd',
          type: 'line',
          xAxisIndex: idx,
          yAxisIndex: idx,
          data: series.map((d) => d.t_med),
          showSymbol: false,
          connectNulls: false,
          lineStyle: { color: '#16A34A', width: 1.5 },
          itemStyle: { color: '#16A34A' }
        },
        {
          name: 'Temp. Mín',
          type: 'line',
          xAxisIndex: idx,
          yAxisIndex: idx,
          data: series.map((d) => d.t_min),
          showSymbol: false,
          connectNulls: false,
          lineStyle: { color: '#2563EB', width: 1.5 },
          itemStyle: { color: '#2563EB' }
        }
      )
    } else if (panel.id === 'press') {
      let maxIdx = -1
      let maxVal = -Infinity
      let minIdx = -1
      let minVal = Infinity
      series.forEach((d, sIdx) => {
        if (typeof d.p_med !== 'number' || Number.isNaN(d.p_med)) return
        if (d.p_med > maxVal) {
          maxVal = d.p_med
          maxIdx = sIdx
        }
        if (d.p_med < minVal) {
          minVal = d.p_med
          minIdx = sIdx
        }
      })

      const pressPoints = []
      if (maxIdx >= 0) {
        pressPoints.push({
          coord: [maxIdx, maxVal],
          value: 'A',
          symbol: 'circle',
          symbolSize: 6,
          itemStyle: { color: tokens.accent },
          label: {
            show: true,
            position: 'top',
            distance: 4,
            formatter: 'A',
            color: tokens.accent,
            fontFamily: FONT_SANS,
            fontWeight: 700,
            fontSize: 12
          }
        })
      }
      if (minIdx >= 0 && minIdx !== maxIdx) {
        pressPoints.push({
          coord: [minIdx, minVal],
          value: 'B',
          symbol: 'circle',
          symbolSize: 6,
          itemStyle: { color: tokens.warm },
          label: {
            show: true,
            position: 'bottom',
            distance: 4,
            formatter: 'B',
            color: tokens.warm,
            fontFamily: FONT_SANS,
            fontWeight: 700,
            fontSize: 12
          }
        })
      }

      yAxes.push({ ...yAxisBase, name: isMobile ? 'hPa' : 'Pressão (hPa)', scale: true })
      chartSeries.push({
        name: 'Pressão',
        type: 'line',
        xAxisIndex: idx,
        yAxisIndex: idx,
        data: series.map((d) => d.p_med),
        showSymbol: false,
        connectNulls: false,
        lineStyle: { color: '#D97706', width: 1.7 },
        itemStyle: { color: '#D97706' },
        markLine: commonMarkLine,
        markPoint: pressPoints.length
          ? { silent: true, animation: false, data: pressPoints }
          : undefined
      })
    } else if (panel.id === 'ur') {
      yAxes.push({ ...yAxisBase, name: isMobile ? '%' : 'UR (%)', min: 0, max: 100, interval: 25 })
      chartSeries.push({
        name: 'Umidade',
        type: 'line',
        xAxisIndex: idx,
        yAxisIndex: idx,
        data: series.map((d) => d.ur_med),
        showSymbol: false,
        connectNulls: false,
        lineStyle: { color: '#0284C7', width: 1.7 },
        itemStyle: { color: '#0284C7' },
        markLine: commonMarkLine
      })
    } else if (panel.id === 'prec') {
      yAxes.push({ ...yAxisBase, name: isMobile ? 'mm' : 'Chuva (mm)', min: 0 })
      chartSeries.push({
        name: 'Precipitação',
        type: 'bar',
        xAxisIndex: idx,
        yAxisIndex: idx,
        data: series.map((d) => d.prec),
        itemStyle: { color: '#1D4ED8' },
        barMaxWidth: 6,
        markLine: commonMarkLine
      })
    } else if (panel.id === 'rad') {
      yAxes.push({ ...yAxisBase, name: isMobile ? 'MJ/m²' : 'Radiação* (MJ/m²)', min: 0 })
      chartSeries.push({
        name: 'Radiação global*',
        type: 'line',
        xAxisIndex: idx,
        yAxisIndex: idx,
        data: series.map((d) => d.rad),
        showSymbol: false,
        connectNulls: false,
        lineStyle: { color: isDark ? '#94A3B8' : '#64748B', width: 1.1 },
        itemStyle: { color: isDark ? '#94A3B8' : '#64748B' },
        areaStyle: { color: isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(100, 116, 139, 0.38)' },
        markLine: commonMarkLine
      })
    } else if (panel.id === 'vel') {
      yAxes.push({ ...yAxisBase, name: isMobile ? 'm/s' : 'Vento (m/s)', min: 0 })
      chartSeries.push({
        name: 'Vel. vento',
        type: 'line',
        xAxisIndex: idx,
        yAxisIndex: idx,
        data: series.map((d) => d.v_vel),
        showSymbol: false,
        connectNulls: false,
        lineStyle: { color: '#7C3AED', width: 1.6 },
        itemStyle: { color: '#7C3AED' },
        markLine: commonMarkLine
      })
    } else if (panel.id === 'dir') {
      yAxes.push({
        ...yAxisBase,
        name: isMobile ? 'Dir.' : 'Dir. vento',
        nameRotate: 0,
        nameGap: 8,
        nameTextStyle: {
          ...yAxisBase.nameTextStyle,
          align: 'right',
          verticalAlign: 'middle'
        },
        min: 0,
        max: 1,
        axisLabel: { show: false },
        splitLine: { show: false }
      })
      chartSeries.push({
        name: 'Direção do vento',
        type: 'custom',
        xAxisIndex: idx,
        yAxisIndex: idx,
        renderItem: renderStripItem,
        data: series.map((d, dIdx) => ({
          value: [dIdx, 1],
          itemStyle: { color: getWindSectorColor(d.v_set, isDark) }
        })),
        markLine: commonMarkLine
      })
    } else if (panel.id === 'massa') {
      yAxes.push({
        ...yAxisBase,
        name: isMobile ? 'Massa' : 'Sist. atm.',
        nameRotate: 0,
        nameGap: 8,
        nameTextStyle: {
          ...yAxisBase.nameTextStyle,
          align: 'right',
          verticalAlign: 'middle'
        },
        min: 0,
        max: 1,
        axisLabel: { show: false },
        splitLine: { show: false }
      })
      chartSeries.push({
        name: 'Sistema atmosférico',
        type: 'custom',
        xAxisIndex: idx,
        yAxisIndex: idx,
        renderItem: renderStripItem,
        data: series.map((d, dIdx) => ({
          value: [dIdx, 1],
          itemStyle: { color: getMassHex(d.massa) }
        })),
        markLine: commonMarkLine
      })
    }
  })

  const topMonthAxis = {
    type: 'category',
    gridIndex: 0,
    position: 'top',
    data: dates,
    boundaryGap: activePanels[0]?.id === 'prec' || activePanels[0]?.id === 'dir' || activePanels[0]?.id === 'massa',
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { show: false },
    axisPointer: { show: false },
    axisLabel: {
      show: true,
      interval: 0,
      margin: 8,
      fontFamily: FONT_SANS,
      fontWeight: 600,
      fontSize: isMobile ? 10 : 11,
      color: tokens.ink,
      formatter: (_val, idx) => monthMidLabels.get(idx) || ''
    }
  }
  xAxes.push(topMonthAxis)

  const allXIndices = activePanels.map((_, i) => i)
  allXIndices.push(xAxes.length - 1)

  const mobileStartIdx = isMobile && dates.length > 60 ? dates.length - 60 : 0
  const mobileEndIdx = dates.length - 1

  const option = {
    legend: { show: false },
    grid: grids,
    xAxis: xAxes,
    yAxis: yAxes,
    series: chartSeries,
    axisPointer: {
      link: [{ xAxisIndex: 'all' }],
      label: {
        backgroundColor: tokens.accent,
        fontFamily: FONT_MONO,
        fontSize: 10.5
      }
    },
    tooltip: {
      trigger: 'axis',
      confine: true,
      triggerOn: 'mousemove|click',
      axisPointer: {
        type: 'line',
        lineStyle: { color: tokens.accent, width: 1, type: 'dashed' }
      },
      formatter: (params) => {
        const list = Array.isArray(params) ? params : [params]
        const dataIdx = list[0]?.dataIndex
        const day = typeof dataIdx === 'number' ? series[dataIdx] : null
        if (!day) return ''

        const fmtVal = (v, unit) => {
          const num = fmtNum(v, 1)
          return num === '—' ? '—' : `${num} ${unit}`
        }

        const normMass = normalizeMass(day.massa)
        const massInfo = GLOSSARIO[normMass]
        const massHex = getMassHex(day.massa)
        const windText = !day.v_set
          ? '—'
          : day.v_set === 'C'
            ? 'Calmo (<0,5 m/s)'
            : `${day.v_set}${day.v_dir !== null && day.v_dir !== undefined ? ` (${fmtInt(day.v_dir)}°)` : ''}`

        const lines = [
          `<div style="font-family:${FONT_MONO};font-weight:700;margin-bottom:4px;">${formatDateBr(day.data)}</div>`
        ]
        if (enabledPanels.temp !== false) {
          lines.push(
            `<div>Temp: <span style="color:#DC2626;font-family:${FONT_MONO}">${fmtVal(day.t_max, '°C')}</span> / <span style="color:#16A34A;font-family:${FONT_MONO}">${fmtVal(day.t_med, '°C')}</span> / <span style="color:#2563EB;font-family:${FONT_MONO}">${fmtVal(day.t_min, '°C')}</span></div>`
          )
        }
        if (enabledPanels.press !== false) {
          lines.push(`<div>Pressão: <strong style="font-family:${FONT_MONO}">${fmtVal(day.p_med, 'hPa')}</strong></div>`)
        }
        if (enabledPanels.ur !== false) {
          lines.push(`<div>Umidade: <strong style="font-family:${FONT_MONO}">${fmtVal(day.ur_med, '%')}</strong></div>`)
        }
        if (enabledPanels.prec !== false) {
          lines.push(`<div>Chuva: <strong style="font-family:${FONT_MONO}">${fmtVal(day.prec, 'mm')}</strong></div>`)
        }
        if (enabledPanels.rad !== false) {
          lines.push(`<div>Radiação*: <strong style="font-family:${FONT_MONO}">${fmtVal(day.rad, 'MJ/m²')}</strong></div>`)
        }
        if (enabledPanels.vel !== false) {
          lines.push(`<div>Vento: <strong style="font-family:${FONT_MONO}">${fmtVal(day.v_vel, 'm/s')}</strong></div>`)
        }
        if (enabledPanels.dir !== false) {
          lines.push(`<div>Dir. vento: <strong>${windText}</strong></div>`)
        }
        if (enabledPanels.massa !== false) {
          const desc = day.descricao ? `<div style="color:${tokens.muted};font-size:11px;max-width:240px;white-space:normal;">${truncateText(day.descricao, 85)}</div>` : ''
          lines.push(
            `<div style="margin-top:3px;"><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${massHex};margin-right:5px;"></span><strong>${normMass}</strong> — ${massInfo?.nome || normMass}</div>${desc}`
          )
        }
        return lines.join('')
      }
    },
    dataZoom: includeDataZoom
      ? [
          {
            type: 'inside',
            xAxisIndex: allXIndices,
            startValue: mobileStartIdx,
            endValue: mobileEndIdx,
            zoomOnMouseWheel: 'ctrl',
            moveOnMouseMove: true,
            moveOnMouseWheel: false
          },
          {
            type: 'slider',
            xAxisIndex: allXIndices,
            startValue: mobileStartIdx,
            endValue: mobileEndIdx,
            bottom: 10,
            height: 24,
            left: gridLeft,
            right: gridRight,
            borderColor: tokens.ruleStrong,
            fillerColor: isDark ? 'rgba(140, 192, 228, 0.18)' : 'rgba(28, 79, 116, 0.14)',
            handleStyle: { color: tokens.accent },
            textStyle: { fontFamily: FONT_MONO, fontSize: 10, color: tokens.muted }
          }
        ]
      : undefined
  }

  return { option, height: totalHeight }
}
