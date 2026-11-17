import { lazy, Suspense } from 'react'
import { Download } from 'lucide-react'

const PerspectiveExplorer = lazy(() => import('./PerspectiveExplorer'))

export default function ExploreSection({ filteredData = [], theme = 'light', onExportCsv }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
      <div className="cw-surface" style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.15rem', marginBottom: '2px' }}>Exportação do recorte filtrado</h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
            Baixe os {filteredData.length.toLocaleString('pt-BR')} registros filtrados em CSV (UTF-8 com BOM, separador vírgula, decimal ponto, datas ISO, sem alterar valores originais).
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => onExportCsv(true)}
            disabled={filteredData.length === 0}
            className="btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Download size={15} /> CSV (Classificação final)
          </button>
          <button
            type="button"
            onClick={() => onExportCsv(false)}
            disabled={filteredData.length === 0}
            className="btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Download size={15} /> CSV (Predição original da IA)
          </button>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="cw-surface" style={{ padding: '32px', color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
            Carregando laboratório multidimensional...
          </div>
        }
      >
        <PerspectiveExplorer filteredData={filteredData} theme={theme} />
      </Suspense>
    </div>
  )
}
