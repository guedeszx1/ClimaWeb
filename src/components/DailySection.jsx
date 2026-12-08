import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import BrazilMap from './BrazilMap'
import GlossaryTerm from './GlossaryTerm'
import MassBadge from './MassBadge'
import StationGlyph from './synoptic/StationGlyph'
import { normalizeMass } from '../constants/glossario'
import { getDomainLabel, getDomainShortLabel } from '../domain/climaticDomains'
import { AUDIT_STATUS_OPTIONS, getAuditBucket } from '../constants/climaStatus'
import { fetchInmetRegiaoDiario } from '../services/inmetService'
import { fmtInt, fmtNum } from '../utils/format'
import { asset } from '../utils/asset'

const DAILY_PAGE_SIZE = 50
const IMAGE_SUFFIXES = ['0000_+0', '0000_+6', '0000_+12', '0000_+9', '1200_+0']

const getStatusMeaning = (status) => {
  const bucket = getAuditBucket(status)
  return AUDIT_STATUS_OPTIONS.find((o) => o.key === bucket) || AUDIT_STATUS_OPTIONS[0]
}

export default function DailySection({
  filteredData = [],
  dailySelectedDate,
  setDailySelectedDate,
  dailyPage,
  setDailyPage
}) {
  const [imageAttempt, setImageAttempt] = useState({ date: '', step: 0, error: false })
  const [inmetRecords, setInmetRecords] = useState([])

  useEffect(() => {
    let cancelled = false
    fetchInmetRegiaoDiario()
      .then((res) => {
        if (!cancelled) setInmetRecords(res.records || [])
      })
      .catch(() => {
        if (!cancelled) setInmetRecords([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  const uniqueFilteredDates = useMemo(() => {
    return [...new Set(filteredData.map((item) => item.data_exibicao))].filter(Boolean).sort((a, b) => b.localeCompare(a))
  }, [filteredData])

  const dateLimitsFiltered = useMemo(() => {
    if (uniqueFilteredDates.length === 0) return { min: '', max: '' }
    return {
      min: uniqueFilteredDates[uniqueFilteredDates.length - 1],
      max: uniqueFilteredDates[0]
    }
  }, [uniqueFilteredDates])

  const effectiveDailyDate = useMemo(() => {
    if (uniqueFilteredDates.length === 0) return ''
    return uniqueFilteredDates.includes(dailySelectedDate)
      ? dailySelectedDate
      : uniqueFilteredDates[0]
  }, [uniqueFilteredDates, dailySelectedDate])

  const totalDailyPages = Math.max(1, Math.ceil(filteredData.length / DAILY_PAGE_SIZE))
  const currentDailyPage = Math.min(dailyPage, totalDailyPages)
  const paginatedDailyRows = useMemo(() => {
    const startIdx = (currentDailyPage - 1) * DAILY_PAGE_SIZE
    return filteredData.slice(startIdx, startIdx + DAILY_PAGE_SIZE)
  }, [filteredData, currentDailyPage])

  const dailyMapData = useMemo(() => {
    if (!effectiveDailyDate) return {}
    const dayRecords = filteredData.filter((item) => item.data_exibicao === effectiveDailyDate)
    const mapping = {}
    dayRecords.forEach((item) => {
      mapping[item.regiao] = normalizeMass(item.massa_de_ar_final)
    })
    return mapping
  }, [filteredData, effectiveDailyDate])

  const dailySelectedRowDetails = useMemo(() => {
    if (!effectiveDailyDate) return []
    return filteredData.filter((item) => item.data_exibicao === effectiveDailyDate)
  }, [filteredData, effectiveDailyDate])

  const inmetForDayByRegion = useMemo(() => {
    const map = new Map()
    if (!effectiveDailyDate || !inmetRecords.length) return map
    inmetRecords.forEach((rec) => {
      if (rec.data === effectiveDailyDate && rec.regiao) {
        map.set(rec.regiao, rec)
      }
    })
    return map
  }, [inmetRecords, effectiveDailyDate])

  const activeAttempt = imageAttempt.date === effectiveDailyDate
    ? imageAttempt
    : { date: effectiveDailyDate, step: 0, error: false }

  const synopticImageSrc = useMemo(() => {
    if (!effectiveDailyDate) return ''
    const parts = effectiveDailyDate.split('-')
    if (parts.length !== 3) return ''
    const [year, month, day] = parts
    const suffix = IMAGE_SUFFIXES[activeAttempt.step] || IMAGE_SUFFIXES[0]
    return asset(`cartas_sinoticas/${year}/web_AS_analise_${year}${month}${day}${suffix}.png`)
  }, [effectiveDailyDate, activeAttempt.step])

  const handleSynopticError = () => {
    if (!effectiveDailyDate) return
    const nextStep = activeAttempt.step + 1
    if (nextStep < IMAGE_SUFFIXES.length) {
      setImageAttempt({ date: effectiveDailyDate, step: nextStep, error: false })
    } else {
      setImageAttempt({ date: effectiveDailyDate, step: activeAttempt.step, error: true })
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="responsive-grid-two-cols-asymmetric">
        {/* Tabela paginada */}
        <div className="cw-surface" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.15rem', marginBottom: '4px' }}>Laboratório sinótico diário</h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
              Selecione uma data no calendário ou na tabela para inspecionar massas, <GlossaryTerm term="carta sinótica">carta sinótica</GlossaryTerm> e estações INMET.
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '200px' }}>
              <label htmlFor="daily-date-select" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>Data de referência</label>
              <input
                id="daily-date-select"
                type="date"
                value={effectiveDailyDate}
                onChange={(e) => {
                  if (e.target.value) setDailySelectedDate(e.target.value)
                }}
                className="premium-input"
                min={dateLimitsFiltered.min}
                max={dateLimitsFiltered.max}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px', fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
              <span>
                <span className="cw-stamp">100% IA</span> não auditado
              </span>
              <span>
                <span className="cw-stamp cw-stamp--ok">Validado</span> confirmado
              </span>
              <span>
                <span className="cw-stamp cw-stamp--error">Corrigido</span> ajustado
              </span>
            </div>
          </div>

          <div className="premium-table-wrapper cw-daily-desktop-table" style={{ maxHeight: '480px', overflowY: 'auto' }}>
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Região</th>
                  <th>Massa Final</th>
                  <th>Estação</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {paginatedDailyRows.map((item) => {
                  const isSelected = item.data_exibicao === effectiveDailyDate
                  const statusMeta = getStatusMeaning(item.status_informacao)
                  const normMass = normalizeMass(item.massa_de_ar_final)
                  return (
                    <tr
                      key={`${item.data_exibicao}-${item.regiao}`}
                      className={isSelected ? 'selected' : ''}
                      tabIndex={0}
                      aria-selected={isSelected}
                      onClick={() => setDailySelectedDate(item.data_exibicao)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setDailySelectedDate(item.data_exibicao)
                        }
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <td className="tabular-nums" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{item.data_exibicao}</td>
                      <td title={getDomainLabel(item.regiao)}>{getDomainShortLabel(item.regiao)}</td>
                      <td><MassBadge mass={normMass} bold /></td>
                      <td>{item.estacao}</td>
                      <td>
                        <span
                          title={statusMeta.description}
                          className={`cw-stamp ${statusMeta.key === 'corrigido' ? 'cw-stamp--error' : statusMeta.key === 'validado' ? 'cw-stamp--ok' : ''}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile compact list (no horizontal page overflow) */}
          <div className="cw-daily-mobile-list">
            {paginatedDailyRows.map((item) => {
              const isSelected = item.data_exibicao === effectiveDailyDate
              const statusMeta = getStatusMeaning(item.status_informacao)
              const normMass = normalizeMass(item.massa_de_ar_final)
              return (
                <button
                  key={`m-${item.data_exibicao}-${item.regiao}`}
                  type="button"
                  onClick={() => setDailySelectedDate(item.data_exibicao)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 12px',
                    border: 'none',
                    borderBottom: '1px solid var(--rule)',
                    background: isSelected ? 'var(--field-fill)' : 'var(--sheet)',
                    color: 'var(--ink)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span className="tabular-nums" style={{ fontWeight: 600, fontSize: '0.875rem' }}>{item.data_exibicao}</span>
                    <span style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>{getDomainShortLabel(item.regiao)} · {item.estacao}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <MassBadge mass={normMass} bold />
                    <span className={`cw-stamp ${statusMeta.key === 'corrigido' ? 'cw-stamp--error' : statusMeta.key === 'validado' ? 'cw-stamp--ok' : ''}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>

          {totalDailyPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
              <span className="tabular-nums">
                Página {fmtInt(currentDailyPage)} de {fmtInt(totalDailyPages)} ({fmtInt(filteredData.length)} registros)
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={currentDailyPage <= 1}
                  onClick={() => setDailyPage((p) => Math.max(1, p - 1))}
                  style={{ padding: '4px 10px', fontSize: '0.8125rem' }}
                >
                  Anterior
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={currentDailyPage >= totalDailyPages}
                  onClick={() => setDailyPage((p) => Math.min(totalDailyPages, p + 1))}
                  style={{ padding: '4px 10px', fontSize: '0.8125rem' }}
                >
                  Próxima
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Coluna direita: Glifos do dia + Mapa + Carta Sinótica */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {effectiveDailyDate ? (
            <>
              <div className="cw-surface" style={{ padding: '16px' }}>
                <div style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '10px', color: 'var(--ink)' }}>
                  Síntese sinótica por macrorregião — {effectiveDailyDate}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px 16px' }}>
                  {dailySelectedRowDetails.map((item) => {
                    const st = inmetForDayByRegion.get(item.regiao)
                    return (
                      <div key={item.regiao} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <StationGlyph
                          size={96}
                          showValues={true}
                          label={getDomainLabel(item.regiao)}
                          date={effectiveDailyDate}
                          mass={item.massa_de_ar_final}
                          windDirDeg={st?.v_dir}
                          windSpeedMs={st?.v_vel}
                          tempC={st?.t_med}
                          pressureHpa={st?.p_med}
                          humidityPct={st?.ur_med}
                          precipMm={st?.prec}
                        />
                        <span title={getDomainLabel(item.regiao)} style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--ink)', textAlign: 'center' }}>{getDomainShortLabel(item.regiao)}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <BrazilMap regionMassMap={dailyMapData} title={`Data: ${effectiveDailyDate}`} />

              <div className="cw-surface" style={{ padding: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '10px', gap: '8px', flexWrap: 'wrap' }}>
                  <h3 style={{ fontSize: '1.05rem' }}>Carta sinótica — {effectiveDailyDate}</h3>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>Fonte: INMET — Carta Sinótica de Superfície</span>
                </div>
                {activeAttempt.error ? (
                  <div role="status" style={{ padding: '24px', border: '1px dashed var(--hairline)', borderRadius: '6px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
                    <AlertTriangle size={22} style={{ marginBottom: '6px', color: 'var(--warning)' }} />
                    <div>Carta sinótica não encontrada localmente para {effectiveDailyDate}.</div>
                  </div>
                ) : (
                  <img
                    src={synopticImageSrc || undefined}
                    alt={`Carta Sinótica INMET de ${effectiveDailyDate}`}
                    onError={handleSynopticError}
                    style={{ width: '100%', maxHeight: '320px', objectFit: 'contain', borderRadius: '6px', border: '1px solid var(--hairline)' }}
                  />
                )}
              </div>
            </>
          ) : (
            <div className="cw-surface" style={{ padding: '40px', textAlign: 'center', color: 'var(--ink-muted)' }}>
              Selecione um registro na tabela para visualizar o mapa e a carta sinótica do dia.
            </div>
          )}
        </div>
      </div>

      {/* Boletim sinótico + Valores INMET do dia por região */}
      {effectiveDailyDate && (
        <div className="cw-surface" style={{ padding: '22px' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>Boletim sinótico e estações INMET — {effectiveDailyDate}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
            {dailySelectedRowDetails.map((item) => {
              const normMass = normalizeMass(item.massa_de_ar_final)
              const statusMeta = getStatusMeaning(item.status_informacao)
              const st = inmetForDayByRegion.get(item.regiao)
              return (
                <div
                  key={item.regiao}
                  style={{
                    borderBottom: '1px solid var(--rule)',
                    padding: '10px 4px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', alignItems: 'center' }}>
                    <strong>{getDomainLabel(item.regiao)}</strong>
                    <MassBadge mass={normMass} bold />
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
                    {statusMeta.label} — {statusMeta.description}
                  </div>
                  {item.descricao && (
                    <p style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                      "{item.descricao}"
                    </p>
                  )}
                  {st && (
                    <div className="tabular-nums" style={{ fontSize: '0.8125rem', color: 'var(--ink)', display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '4px' }}>
                      <span>T: {st.t_med !== null ? `${fmtNum(st.t_med, 1)} °C` : '—'}</span>
                      <span>UR: {st.ur_med !== null ? `${fmtInt(st.ur_med)}%` : '—'}</span>
                      <span>P: {st.p_med !== null ? `${fmtInt(st.p_med)} hPa` : '—'}</span>
                      <span>Chuva: {st.prec !== null ? `${fmtNum(st.prec, 1)} mm` : '—'}</span>
                      <span>Vento: {st.v_vel !== null ? `${fmtNum(st.v_vel, 1)} m/s` : '—'}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
