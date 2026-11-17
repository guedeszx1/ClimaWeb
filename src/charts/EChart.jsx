import { useEffect, useRef } from 'react'
import echarts from './echartsSetup'
import { buildChartTheme } from './chartTheme'
import { registerChartOption, unregisterChartOption } from './exportEChart'

export default function EChart({
  option,
  theme = 'light',
  renderer = 'svg',
  height = 320,
  ariaLabel = 'Gráfico interativo',
  summary = '',
  onChartReady,
  style
}) {
  const containerRef = useRef(null)
  const instanceRef = useRef(null)
  const onReadyRef = useRef(onChartReady)

  useEffect(() => {
    onReadyRef.current = onChartReady
  }, [onChartReady])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return undefined

    const chart = echarts.init(el, null, { renderer })
    instanceRef.current = chart
    onReadyRef.current?.(chart)

    const ro = new ResizeObserver(() => {
      if (!chart.isDisposed()) {
        chart.resize()
      }
    })
    ro.observe(el)

    return () => {
      ro.disconnect()
      unregisterChartOption(chart)
      if (!chart.isDisposed()) {
        chart.dispose()
      }
      instanceRef.current = null
    }
  }, [renderer])

  useEffect(() => {
    const chart = instanceRef.current
    if (!chart || chart.isDisposed() || !option) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const { baseOption } = buildChartTheme(theme)
    registerChartOption(chart, option)

    chart.setOption(
      {
        ...baseOption,
        animation: !reducedMotion,
        ...option,
        textStyle: {
          ...baseOption.textStyle,
          ...option.textStyle
        },
        tooltip: option.tooltip === false
          ? { show: false }
          : {
              ...baseOption.tooltip,
              ...option.tooltip
            }
      },
      { notMerge: true, lazyUpdate: true }
    )
  }, [option, theme])

  return (
    <div style={{ width: '100%' }}>
      <div
        ref={containerRef}
        role="img"
        aria-label={ariaLabel}
        style={{
          width: '100%',
          height: typeof height === 'number' ? `${height}px` : height,
          ...style
        }}
      />
      {summary && (
        <p style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>
          {summary}
        </p>
      )}
    </div>
  )
}
