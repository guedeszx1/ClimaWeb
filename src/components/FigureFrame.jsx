import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import MethodNote from './MethodNote'
import { useExportMetadata } from '../context/useExportMetadata'
import { exportPublicationPng, exportFigureSvg, downloadCsvExport } from '../utils/exportHelpers'
import { fmtPct } from '../utils/format'

export default function FigureFrame({
  title,
  caption,
  howToRead,
  method,
  headerRight,
  exportSpec,
  children
}) {
  const contentRef = useRef(null)
  const [exporting, setExporting] = useState(false)
  const meta = useExportMetadata()

  const resolvedSection = exportSpec?.section || meta.section
  const resolvedPeriod = exportSpec?.period ?? meta.periodLabel
  const resolvedN = exportSpec?.n !== undefined ? exportSpec.n : meta.n
  const resolvedFilters = exportSpec?.filtersSummary ?? meta.filtersSummary
  const resolvedTitle = exportSpec?.title || title

  const chartsList = typeof exportSpec?.getCharts === 'function'
    ? exportSpec.getCharts()
    : exportSpec?.charts
  const svgChart = exportSpec?.svgChart || (chartsList?.length === 1 ? chartsList[0]?.chart : null)
  const hasCsv = Boolean(exportSpec?.csvHeaders && exportSpec?.csvRows?.length > 0)

  const handlePng = async () => {
    if (!exportSpec || exporting) return
    setExporting(true)
    try {
      if (typeof exportSpec.onPng === 'function') {
        await exportSpec.onPng()
      } else {
        const activeCharts = typeof exportSpec.getCharts === 'function' ? exportSpec.getCharts() : exportSpec.charts
        await exportPublicationPng({
          section: resolvedSection,
          description: exportSpec.description || 'figura',
          title: resolvedTitle,
          period: resolvedPeriod,
          n: resolvedN,
          filtersSummary: resolvedFilters,
          usesInmet: Boolean(exportSpec.usesInmet),
          massesPresent: exportSpec.massesPresent || [],
          hasGlyphs: Boolean(exportSpec.hasGlyphs),
          charts: activeCharts,
          domNode: activeCharts?.length ? null : (exportSpec.domRef?.current || contentRef.current)
        })
      }
    } finally {
      setExporting(false)
    }
  }

  const handleSvg = async () => {
    const activeCharts = typeof exportSpec?.getCharts === 'function' ? exportSpec.getCharts() : exportSpec?.charts
    const targetSvg = exportSpec?.svgChart || (activeCharts?.length === 1 ? activeCharts[0]?.chart : null)
    if (!targetSvg) return
    await exportFigureSvg({
      chart: targetSvg,
      section: resolvedSection,
      description: exportSpec.description || 'figura',
      period: resolvedPeriod
    })
  }

  const handleCsv = () => {
    if (!hasCsv) return
    downloadCsvExport({
      headers: exportSpec.csvHeaders,
      rows: exportSpec.csvRows,
      section: resolvedSection,
      description: exportSpec.description || 'dados',
      period: resolvedPeriod
    })
  }

  return (
    <figure className="cw-figure">
      <div className="cw-figure-header" style={{ flexWrap: 'wrap', gap: '8px' }}>
        <figcaption className="cw-figure-title">{title}</figcaption>
        {(headerRight || exportSpec) && (
          <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {headerRight}
            {exportSpec && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handlePng}
                  disabled={exporting}
                  aria-label={`Exportar "${resolvedTitle}" em PNG`}
                  className="btn-secondary"
                  style={{ padding: '4px 9px', fontSize: '0.78rem', minHeight: '32px' }}
                >
                  <Download size={13} /> {exporting ? 'Gerando...' : 'PNG'}
                </button>
                {(svgChart || exportSpec.hasSvg) && (
                  <button
                    type="button"
                    onClick={handleSvg}
                    aria-label={`Exportar "${resolvedTitle}" em SVG`}
                    className="btn-secondary"
                    style={{ padding: '4px 9px', fontSize: '0.78rem', minHeight: '32px' }}
                  >
                    <Download size={13} /> SVG
                  </button>
                )}
                {hasCsv && (
                  <button
                    type="button"
                    onClick={handleCsv}
                    aria-label={`Exportar dados de "${resolvedTitle}" em CSV`}
                    className="btn-secondary"
                    style={{ padding: '4px 9px', fontSize: '0.78rem', minHeight: '32px' }}
                  >
                    <Download size={13} /> CSV
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div ref={contentRef}>{children}</div>

      {(caption || meta.n > 0) && (
        <div className="cw-figure-footer" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px 16px' }}>
          <span>{caption}</span>
          {meta.n > 0 && (
            <Link to="/legal/transparencia-ia" style={{ color: 'var(--ink-muted)', textDecoration: 'underline', textUnderlineOffset: '2px', whiteSpace: 'nowrap' }}>
              {meta.auditedPct !== null && meta.auditedPct !== undefined
                ? `Classificação por IA, auditada em ${fmtPct(meta.auditedPct, 1)}`
                : 'Classificação por IA — transparência'}
            </Link>
          )}
        </div>
      )}

      <MethodNote howToRead={howToRead} method={method} />
    </figure>
  )
}
