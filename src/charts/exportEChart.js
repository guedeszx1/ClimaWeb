import echarts from './echartsSetup'
import { buildChartTheme } from './chartTheme'

const chartOptionRegistry = new WeakMap()

export function registerChartOption(chart, option) {
  if (chart && option) {
    chartOptionRegistry.set(chart, option)
  }
}

export function unregisterChartOption(chart) {
  if (chart) {
    chartOptionRegistry.delete(chart)
  }
}

const DARK_TO_LIGHT_HEX = {
  '#0c131c': '#F7F9FB',
  '#121b27': '#FFFFFF',
  '#233142': '#DCE3EA',
  '#3e5167': '#A9B6C3',
  '#e6ecf3': '#0F1C2E',
  '#9fb0c3': '#4A5A6C',
  '#6fa8e8': '#1B5FAA',
  '#f08077': '#C0392F',
  '#182434': '#EDF2F7'
}

export function toLightOption(value) {
  if (value === null || value === undefined) return value
  if (typeof value === 'string') {
    const mapped = DARK_TO_LIGHT_HEX[value.trim().toLowerCase()]
    return mapped || value
  }
  if (Array.isArray(value)) {
    return value.map(toLightOption)
  }
  if (typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      if (typeof v === 'function') {
        out[k] = v
      } else {
        out[k] = toLightOption(v)
      }
    }
    return out
  }
  return value
}

export function renderChartToLightDataUrl(
  chart,
  { type = 'png', width = 880, height = 360, pixelRatio = 3 } = {}
) {
  if (!chart || chart.isDisposed()) return null
  const option = chartOptionRegistry.get(chart)
  if (!option) {
    return chart.getDataURL({
      type,
      pixelRatio,
      backgroundColor: '#FFFFFF',
      excludeComponents: ['dataZoom', 'toolbox']
    })
  }

  const host = document.createElement('div')
  host.style.position = 'fixed'
  host.style.left = '-10000px'
  host.style.top = '0'
  host.style.width = `${width}px`
  host.style.height = `${height}px`
  host.style.pointerEvents = 'none'
  document.body.appendChild(host)

  const tempChart = echarts.init(host, null, {
    renderer: type === 'svg' ? 'svg' : 'canvas',
    width,
    height
  })

  try {
    const { baseOption } = buildChartTheme('light')
    const lightOption = toLightOption(option)
    tempChart.setOption(
      {
        ...baseOption,
        animation: false,
        ...lightOption,
        textStyle: {
          ...baseOption.textStyle,
          ...lightOption.textStyle
        },
        tooltip: { show: false }
      },
      { notMerge: true }
    )

    return tempChart.getDataURL({
      type,
      pixelRatio,
      backgroundColor: '#FFFFFF',
      excludeComponents: ['dataZoom', 'toolbox']
    })
  } finally {
    if (!tempChart.isDisposed()) {
      tempChart.dispose()
    }
    host.remove()
  }
}

export async function exportEChartSvg(chart, filename = 'grafico') {
  if (!chart || chart.isDisposed()) return
  if (document.fonts?.ready) {
    await document.fonts.ready
  }
  const dom = chart.getDom?.()
  const w = Math.max(760, dom?.clientWidth || 880)
  const h = Math.max(260, dom?.clientHeight || 360)
  const dataUrl = renderChartToLightDataUrl(chart, { type: 'svg', width: w, height: h })
  if (!dataUrl) return
  const link = document.createElement('a')
  link.download = filename.endsWith('.svg') ? filename : `${filename}.svg`
  link.href = dataUrl
  link.click()
}

export async function exportEChartPng(chart, filename = 'grafico', backgroundColor = '#FFFFFF') {
  if (!chart || chart.isDisposed()) return
  if (document.fonts?.ready) {
    await document.fonts.ready
  }
  const dom = chart.getDom?.()
  const w = Math.max(760, dom?.clientWidth || 880)
  const h = Math.max(260, dom?.clientHeight || 360)
  const dataUrl = renderChartToLightDataUrl(chart, { type: 'png', width: w, height: h, pixelRatio: 3 })
  if (!dataUrl) {
    const fallback = chart.getDataURL({
      type: 'png',
      pixelRatio: 3,
      backgroundColor,
      excludeComponents: ['dataZoom', 'toolbox']
    })
    const link = document.createElement('a')
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`
    link.href = fallback
    link.click()
    return
  }
  const link = document.createElement('a')
  link.download = filename.endsWith('.png') ? filename : `${filename}.png`
  link.href = dataUrl
  link.click()
}
