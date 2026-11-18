import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import EChart from '../../charts/EChart'
import { buildRitmicaEChartOption } from './ritmicaEChartSpec'

const getInitialIsMobile = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches

export default function RitmicaChart({
  series = [],
  enabledPanels = {},
  theme = 'light',
  onSelectDay,
  stationLabel = 'estação INMET',
  highlightedPanels = []
}) {
  const [isMobile, setIsMobile] = useState(getInitialIsMobile)
  const seriesRef = useRef(series)
  const onSelectDayRef = useRef(onSelectDay)

  useEffect(() => {
    seriesRef.current = series
  }, [series])

  useEffect(() => {
    onSelectDayRef.current = onSelectDay
  }, [onSelectDay])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(max-width: 640px)')
    const onChange = (e) => setIsMobile(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const { option, height } = useMemo(
    () =>
      buildRitmicaEChartOption({
        series,
        enabledPanels,
        theme,
        isMobile,
        includeDataZoom: true,
        highlightedPanels
      }),
    [series, enabledPanels, theme, isMobile, highlightedPanels]
  )

  const handleChartReady = useCallback((chart) => {
    const zr = chart.getZr()
    zr.on('click', (params) => {
      if (!onSelectDayRef.current || !seriesRef.current.length) return
      const pt = chart.convertFromPixel({ gridIndex: 0 }, [params.offsetX, params.offsetY])
      if (!pt || Number.isNaN(pt[0])) return
      const idx = Math.round(pt[0])
      const day = seriesRef.current[idx]
      if (day?.data) {
        onSelectDayRef.current(day.data)
      }
    })
  }, [])

  if (!option) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
        Selecione ao menos um painel e um período válido para visualizar a análise rítmica.
      </div>
    )
  }

  const summary = `Gráfico de análise rítmica de ${stationLabel} com ${series.length} dias.`

  return (
    <div style={{ width: '100%' }}>
      {isMobile && series.length > 60 && (
        <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '6px' }}>
          Modo compacto móvel: exibindo janela inicial de 60 dias. Arraste a barra inferior ou faça pinça para navegar no período completo.
        </div>
      )}
      <EChart
        option={option}
        theme={theme}
        renderer="svg"
        height={height}
        ariaLabel={`Gráfico de análise rítmica — ${stationLabel}`}
        summary={summary}
        onChartReady={handleChartReady}
      />
    </div>
  )
}
