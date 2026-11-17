import { Link } from 'react-router-dom'
import { fmtInt, fmtPct } from '../utils/format'

export default function TotalsLine({
  total = 0,
  distinctDays = 0,
  periodStart = '',
  periodEnd = '',
  auditedCount = 0,
  iaCorrectCount = 0,
  iaAccuracy = null
}) {
  return (
    <div className="cw-stat-row" role="region" aria-label="Resumo do recorte">
      <div className="cw-stat-cell">
        <span className="cw-stat-label">Registros região-dia</span>
        <span className="cw-stat-val">{fmtInt(total)}</span>
        <span className="cw-stat-sub">no recorte ativo</span>
      </div>
      <div className="cw-stat-cell">
        <span className="cw-stat-label">Dias distintos</span>
        <span className="cw-stat-val">{fmtInt(distinctDays)}</span>
        <span className="cw-stat-sub">datas sinóticas</span>
      </div>
      <div className="cw-stat-cell">
        <span className="cw-stat-label">Período</span>
        <span className="cw-stat-val" style={{ fontSize: '0.9375rem', lineHeight: 1.45 }}>
          {periodStart && periodEnd ? (
            <>
              <span style={{ whiteSpace: 'nowrap' }}>{periodStart}</span>{' → '}
              <span style={{ whiteSpace: 'nowrap' }}>{periodEnd}</span>
            </>
          ) : '—'}
        </span>
        <span className="cw-stat-sub">série filtrada</span>
      </div>
      <div className="cw-stat-cell">
        <span className="cw-stat-label">Auditados</span>
        <span className="cw-stat-val">{fmtInt(auditedCount)}</span>
        <span className="cw-stat-sub">
          {total > 0 ? (
            <Link to="/legal/transparencia-ia" style={{ color: 'var(--ink-muted)', textDecoration: 'underline', textUnderlineOffset: '2px' }}>
              Classificação por IA, auditada em {fmtPct((auditedCount / total) * 100, 1)}
            </Link>
          ) : '—'}
        </span>
      </div>
      <div className="cw-stat-cell">
        <span className="cw-stat-label">Acurácia da IA</span>
        <span className="cw-stat-val">
          {iaAccuracy === null ? '—' : fmtPct(iaAccuracy, 1)}
        </span>
        <span className="cw-stat-sub">
          {auditedCount > 0 ? `${fmtInt(iaCorrectCount)}/${fmtInt(auditedCount)} auditados` : 'sem amostra'}
        </span>
      </div>
    </div>
  )
}
