import { Download } from 'lucide-react'
import DataExplorer from './DataExplorer'

export default function ExploreSection({ filteredData = [], theme = 'light', onExportCsv }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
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

      <DataExplorer filteredData={filteredData} theme={theme} />
    </div>
  )
}
