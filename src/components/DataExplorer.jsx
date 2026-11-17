import { useMemo } from 'react'
import { GraphicWalker } from '@kanaries/graphic-walker'
import { GRAPHIC_WALKER_PT_BR } from '../constants/graphicWalkerPtBr'

export default function DataExplorer({ filteredData, theme = 'light' }) {
  const fields = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return []

    const inferedTypes = {}
    const sampleRows = filteredData.slice(0, 10)

    sampleRows.forEach((row) => {
      Object.entries(row).forEach(([key, val]) => {
        if (val !== null && val !== undefined && val !== '') {
          if (!inferedTypes[key]) {
            inferedTypes[key] = typeof val === 'number' ? 'quantitative' : 'nominal'
          }
        }
      })
    })

    Object.keys(filteredData[0]).forEach((key) => {
      if (!inferedTypes[key]) inferedTypes[key] = 'nominal'
    })

    return Object.entries(inferedTypes).map(([key, semanticType]) => ({
      fid: key,
      name: key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      semanticType,
      analyticType: semanticType === 'quantitative' ? 'measure' : 'dimension'
    }))
  }, [filteredData])

  return (
    <div className="cw-surface" style={{ padding: '20px', minHeight: '760px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div>
        <h3 style={{ fontSize: '1.15rem', marginBottom: '4px' }}>Laboratório de exploração multidimensional</h3>
        <p style={{ color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
          Arraste dimensões e medidas para construir tabelas dinâmicas e gráficos ad-hoc sobre os registros filtrados. Para exportar dados padronizados, utilize os botões CSV acima.
        </p>
      </div>

      <div style={{ flexGrow: 1, minHeight: '680px', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--hairline)' }}>
        {filteredData && filteredData.length > 0 ? (
          <GraphicWalker
            data={filteredData}
            fields={fields}
            dark={theme === 'dark' ? 'dark' : 'light'}
            themeKey="vega"
            i18nLang="pt-BR"
            i18nResources={{ 'pt-BR': GRAPHIC_WALKER_PT_BR }}
            toolbar={{ exclude: ['export_chart', 'export_code'] }}
          />
        ) : (
          <p style={{ padding: '24px', color: 'var(--ink-muted)' }}>Nenhum dado disponível para exploração com os filtros atuais.</p>
        )}
      </div>
    </div>
  )
}
