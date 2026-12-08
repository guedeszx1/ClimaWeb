import { useState, useMemo, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, ErrorBar } from 'recharts'
import { GLOSSARIO, normalizeMass } from '../constants/glossario'
import { getDomainLabel, getDomainShortLabel } from '../domain/climaticDomains'
import { wilsonCI } from '../utils/stats'
import { fmtInt, fmtNum, fmtPct } from '../utils/format'
import FigureFrame from './FigureFrame'
import GlossaryTerm from './GlossaryTerm'
import MassBadge from './MassBadge'
import {
  isAudited,
  isIaError,
  STATUS_CORRIGIDO_ERRO,
  STATUS_IA_NAO_VALIDADO,
  STATUS_VALIDADO_ACERTO
} from '../constants/climaStatus'
import { AlertTriangle, Calendar, FileEdit, Bot, Shield, Save, Image, ScrollText, Trash2, Lock } from 'lucide-react'
import { asset } from '../utils/asset'

const IMAGE_SUFFIXES = ['0000_+0', '0000_+6', '0000_+12', '0000_+9', '1200_+0']

export default function AuditPanel({ allData = [], filteredData, onRefreshData, role }) {
  const scopedData = filteredData ?? allData
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedRegion, setSelectedRegion] = useState('')
  const [auditOverride, setAuditOverride] = useState({ key: '', iaCorrect: 'Sim', trueMass: 'mEc' })
  const [isSaving, setIsSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Image Viewer state
  const [activeImageTab, setActiveImageTab] = useState('official') // 'official' or 'gabarito'
  const [imageAttempt, setImageAttempt] = useState({ date: '', step: 0, error: false })
  const [gabaritoError, setGabaritoError] = useState(false)
  const [fullscreenImage, setFullscreenImage] = useState(null)

  useEffect(() => {
    if (!fullscreenImage) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setFullscreenImage(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [fullscreenImage])

  // 1. Get list of unique dates for the dropdown (strictly respects active filters)
  const uniqueDates = useMemo(() => {
    const dates = [...new Set(scopedData.map(item => item.data_exibicao))].filter(Boolean)
    return dates.sort((a, b) => b.localeCompare(a)) // Descending
  }, [scopedData])

  const effectiveDate = selectedDate || uniqueDates[0] || ''

  // Get regions for the selected date
  const regionsForDate = useMemo(() => {
    if (!effectiveDate) return []
    const regions = allData
      .filter(item => item.data_exibicao === effectiveDate)
      .map(item => item.regiao)
      .filter(Boolean)
    return [...new Set(regions)].sort()
  }, [allData, effectiveDate])

  // Mantém a região já escolhida (ex.: clique na lista de auditorias incompletas)
  const effectiveRegion = regionsForDate.includes(selectedRegion)
    ? selectedRegion
    : (regionsForDate[0] ?? '')

  // Current record details
  const currentRecord = useMemo(() => {
    if (!effectiveDate || !effectiveRegion) return null
    return allData.find(item => item.data_exibicao === effectiveDate && item.regiao === effectiveRegion) || null
  }, [allData, effectiveDate, effectiveRegion])

  const currentRecordKey = `${effectiveDate}::${effectiveRegion}`
  const defaultIaCorrect = currentRecord
    ? (currentRecord.massa_de_ar_ia === currentRecord.massa_de_ar_final ? 'Sim' : 'Não')
    : 'Sim'
  const defaultTrueMass = currentRecord?.massa_de_ar_final || 'mEc'
  const iaCorrect = auditOverride.key === currentRecordKey ? auditOverride.iaCorrect : defaultIaCorrect
  const trueMass = auditOverride.key === currentRecordKey ? auditOverride.trueMass : defaultTrueMass

  // Image Source Resolution and Fallback Chain
  const activeAttempt = imageAttempt.date === effectiveDate
    ? imageAttempt
    : { date: effectiveDate, step: 0, error: false }
  const imageError = activeAttempt.error
  const imageSrc = useMemo(() => {
    if (!effectiveDate) return ''
    const parts = effectiveDate.split('-')
    if (parts.length !== 3) return ''
    const [year, month, day] = parts
    const suffix = IMAGE_SUFFIXES[activeAttempt.step] || IMAGE_SUFFIXES[0]
    return asset(`cartas_sinoticas/${year}/web_AS_analise_${year}${month}${day}${suffix}.png`)
  }, [effectiveDate, activeAttempt.step])

  const handleImageError = () => {
    if (!effectiveDate) return
    const nextStep = activeAttempt.step + 1
    if (nextStep < IMAGE_SUFFIXES.length) {
      setImageAttempt({ date: effectiveDate, step: nextStep, error: false })
    } else {
      setImageAttempt({ date: effectiveDate, step: activeAttempt.step, error: true })
    }
  }

  // 2. Identify incomplete daily audits (To-Do List)
  const incompleteAudits = useMemo(() => {
    const dailyGroups = {}
    allData.forEach(item => {
      const date = item.data_exibicao
      if (!date) return
      if (!dailyGroups[date]) {
        dailyGroups[date] = { date, total: 0, audited: 0, missing: [] }
      }
      dailyGroups[date].total++
      const recordAudited = isAudited(item.status_informacao)
      if (recordAudited) {
        dailyGroups[date].audited++
      } else {
        dailyGroups[date].missing.push(item.regiao)
      }
    })

    return Object.values(dailyGroups)
      .filter(g => g.audited > 0 && g.audited < g.total)
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [allData])

  // 3. Filter audited records (respects active sidebar/header filters)
  const auditedRecords = useMemo(() => {
    return scopedData.filter(item => isAudited(item.status_informacao))
  }, [scopedData])

  // 4. Statistics (Publication Quality with Wilson 95% CI & row %)
  const statistics = useMemo(() => {
    const total = auditedRecords.length
    if (total === 0) {
      return { total: 0, correctCount: 0, accuracy: 0, ciLow: 0, ciHigh: 0, errors: 0, confusionMatrix: {}, rowTotals: {}, regionAcc: [], maxMatrixVal: 0 }
    }

    let correctCount = 0
    const confusionMatrix = {}
    const rowTotals = {}
    const regionStats = {}

    const masses = Object.keys(GLOSSARIO)
    masses.forEach(actual => {
      confusionMatrix[actual] = {}
      rowTotals[actual] = 0
      masses.forEach(predicted => {
        confusionMatrix[actual][predicted] = 0
      })
    })

    auditedRecords.forEach(item => {
      const actual = normalizeMass(item.massa_de_ar_final)
      const predicted = normalizeMass(item.massa_de_ar_ia)
      const isCorrect = (item.massa_de_ar_final || 'Não Informada') === (item.massa_de_ar_ia || 'Não Informada')

      if (isCorrect) correctCount++

      confusionMatrix[actual][predicted]++
      rowTotals[actual]++

      const reg = item.regiao
      if (!regionStats[reg]) {
        regionStats[reg] = { total: 0, correct: 0 }
      }
      regionStats[reg].total++
      if (isCorrect) regionStats[reg].correct++
    })

    const globalCi = wilsonCI(correctCount, total)
    const errors = total - correctCount

    const regionAcc = Object.entries(regionStats)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([reg, stat]) => {
        const ci = wilsonCI(stat.correct, stat.total)
        const acc = Number(ci.p.toFixed(1))
        return {
          name: reg,
          macrotipo: getDomainLabel(reg),
          label: `${getDomainShortLabel(reg)} (n=${stat.total}${stat.total < 30 ? '*' : ''})`,
          Acurácia: acc,
          ciError: [Number((acc - ci.low).toFixed(1)), Number((ci.high - acc).toFixed(1))],
          ciLow: ci.low,
          ciHigh: ci.high,
          Erros: stat.total - stat.correct,
          Total: stat.total,
          smallSample: stat.total < 30
        }
      })

    let maxMatrixVal = 0
    Object.values(confusionMatrix).forEach(row => {
      Object.values(row).forEach(val => {
        if (val > maxMatrixVal) maxMatrixVal = val
      })
    })

    return {
      total,
      correctCount,
      accuracy: globalCi.p,
      ciLow: globalCi.low,
      ciHigh: globalCi.high,
      errors,
      confusionMatrix,
      rowTotals,
      regionAcc,
      maxMatrixVal
    }
  }, [auditedRecords])

  // Save audit
  const handleSaveAudit = async () => {
    if (role !== 'admin') return
    if (!effectiveDate || !effectiveRegion) return
    setIsSaving(true)
    setErrorMsg('')
    setSuccessMsg('')

    const finalMass = iaCorrect === 'Sim' ? (currentRecord?.massa_de_ar_ia || 'Não Informada') : trueMass
    const statusVal = iaCorrect === 'Sim' ? STATUS_VALIDADO_ACERTO : STATUS_CORRIGIDO_ERRO
    const now = new Date().toISOString()

    try {
      const { data, error } = await supabase
        .from('clima_registros')
        .update({
          massa_de_ar_final: finalMass,
          status_informacao: statusVal,
          data_verificacao: now
        })
        .match({
          data_exibicao: effectiveDate,
          regiao: effectiveRegion
        })
        .select('regiao')

      if (error) throw error
      if (!data?.length) throw new Error('nenhum registro foi atualizado. Verifique sua permissão.')

      setSuccessMsg('Validação salva com sucesso!')

      if (onRefreshData) {
        await onRefreshData()
      }
    } catch (err) {
      console.error(err)
      setErrorMsg(`Erro ao salvar no banco: ${err.message}`)
    } finally {
      setIsSaving(false)
    }
  }

  // Reset a specific audit record back to 100% IA
  const handleResetRecord = async (date, region, iaMass) => {
    if (role === 'guest') return
    if (!window.confirm(`Desfazer a validação humana de ${region} em ${date}?`)) return

    try {
      const { data, error } = await supabase
        .from('clima_registros')
        .update({
          massa_de_ar_final: iaMass,
          status_informacao: STATUS_IA_NAO_VALIDADO,
          data_verificacao: null
        })
        .match({
          data_exibicao: date,
          regiao: region
        })
        .select('regiao')

      if (error) throw error
      if (!data?.length) throw new Error('nenhum registro foi atualizado. Verifique sua permissão.')

      setSuccessMsg(`Validação de ${region} (${date}) resetada com sucesso.`)
      setErrorMsg('')
      if (onRefreshData) {
        await onRefreshData()
      }
    } catch (err) {
      console.error(err)
      setErrorMsg(`Erro ao resetar registro: ${err.message}`)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>

      {/* Compact queue of incomplete audits */}
      {incompleteAudits.length > 0 && (
        <div className="cw-surface" style={{ padding: '18px 20px' }}>
          <h4 style={{ color: 'var(--ink)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={18} /> Fila de auditoria
          </h4>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.875rem', marginBottom: '12px' }}>
            Base completa ({allData.length.toLocaleString('pt-BR')} registros): datas com regiões pendentes de revisão. As estatísticas e o histórico abaixo refletem os filtros ativos ({scopedData.length.toLocaleString('pt-BR')} registros).
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {incompleteAudits.slice(0, 10).map((g) => (
              <button
                key={g.date}
                type="button"
                onClick={() => {
                  setSelectedDate(g.date)
                  if (g.missing.length) setSelectedRegion(g.missing[0])
                }}
                className="btn-secondary"
                style={{
                  padding: '6px 10px',
                  fontSize: '0.8125rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  minHeight: '36px'
                }}
              >
                <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--ink)' }}>{g.date}</span>
                <span style={{ color: 'var(--ink-muted)' }}>
                  ({g.audited}/{g.total})
                </span>
                <span className="tabular-nums" style={{ color: 'var(--warm)', fontWeight: 600 }}>
                  −{g.missing.length} {g.missing.length === 1 ? 'região' : 'regiões'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Row 2: Validation Form (Left) & Image Viewer (Right) */}
      <div className="responsive-grid-form-viewer">

        {/* Validation Form */}
        <div className="cw-surface" style={{ padding: '22px', display: 'flex', flexDirection: 'column' }}>
          <h4 style={{ color: 'var(--ink)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileEdit size={18} /> Formulário de Validação Humana
          </h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flexGrow: 1 }}>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="audit-date-input" style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>Selecione a data da Carta (Calendário):</label>
              <input
                id="audit-date-input"
                type="date"
                value={effectiveDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="premium-input"
                min={uniqueDates.length > 0 ? uniqueDates[uniqueDates.length - 1] : undefined}
                max={uniqueDates.length > 0 ? uniqueDates[0] : undefined}
                disabled={uniqueDates.length === 0}
              />
              {uniqueDates.length === 0 && (
                <p role="status" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', margin: '4px 0 0' }}>
                  Nenhum registro com os filtros atuais.
                </p>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="audit-region-select" style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>Selecione a Região a Avaliar:</label>
              <select
                id="audit-region-select"
                value={effectiveRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="premium-select"
                disabled={!regionsForDate.length}
              >
                {regionsForDate.map(r => (
                  <option key={r} value={r}>{getDomainLabel(r)}</option>
                ))}
              </select>
            </div>

            {currentRecord && (
              <div style={{ paddingTop: '12px', borderTop: '1px solid var(--rule)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <Bot size={15} color="var(--ink-muted)" />
                  <span style={{ color: 'var(--ink-muted)' }}>Classificação da IA:</span>
                  <MassBadge mass={currentRecord.massa_de_ar_ia} bold />
                </div>
                <div style={{ fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <Shield size={15} color="var(--ink-muted)" />
                  <span style={{ color: 'var(--ink-muted)' }}>Status atual:</span>
                  <span className={`cw-stamp ${!isAudited(currentRecord.status_informacao) ? 'cw-stamp--pending' : isIaError(currentRecord.status_informacao) ? 'cw-stamp--error' : 'cw-stamp--ok'}`}>
                    {currentRecord.status_informacao}
                  </span>
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--ink)', lineHeight: 1.5, borderLeft: '2px solid var(--rule-strong)', paddingLeft: '12px' }}>
                  {currentRecord.descricao || 'Sem descrição cadastrada para este registro.'}
                </p>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>A classificação da IA está correta?</span>
              <div style={{ display: 'flex', gap: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="iaCorrect"
                    value="Sim"
                    checked={iaCorrect === 'Sim'}
                    onChange={() => setAuditOverride({ key: currentRecordKey, iaCorrect: 'Sim', trueMass })}
                  />
                  <span>Sim, validar acerto</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="iaCorrect"
                    value="Não"
                    checked={iaCorrect === 'Não'}
                    onChange={() => setAuditOverride({ key: currentRecordKey, iaCorrect: 'Não', trueMass })}
                  />
                  <span>Não, corrigir classificação</span>
                </label>
              </div>
            </div>

            {iaCorrect === 'Não' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label htmlFor="audit-true-mass-select" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Verdadeira Massa de Ar atuante:</label>
                <select
                  id="audit-true-mass-select"
                  value={trueMass}
                  onChange={(e) => setAuditOverride({ key: currentRecordKey, iaCorrect, trueMass: e.target.value })}
                  className="premium-select"
                >
                  {Object.keys(GLOSSARIO).map(m => (
                    <option key={m} value={m}>{m} - {GLOSSARIO[m].nome}</option>
                  ))}
                </select>
              </div>
            )}

            {errorMsg && <div role="alert" aria-live="polite" style={{ color: 'var(--danger)', fontSize: '0.85rem', marginTop: 'auto' }}>{errorMsg}</div>}
            {successMsg && <div role="status" aria-live="polite" style={{ color: 'var(--success)', fontSize: '0.85rem', marginTop: 'auto' }}>{successMsg}</div>}

            <button
              onClick={handleSaveAudit}
              className="btn-primary"
              style={{ width: '100%', padding: '14px', marginTop: 'auto', opacity: role === 'guest' ? 0.5 : 1, cursor: role === 'guest' ? 'not-allowed' : 'pointer' }}
              disabled={isSaving || !currentRecord || role === 'guest'}
              title={role === 'guest' ? "Visitantes não podem editar registros" : ""}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                {isSaving ? 'Salvando...' : (role === 'guest' ? <><Lock size={18} /> Bloqueado</> : <><Save size={18} /> Salvar Validação</>)}
              </div>
            </button>

          </div>
        </div>

        {/* Synoptic Chart & Bounding Boxes Image Viewer */}
        <div className="cw-surface" style={{ padding: '22px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <h4 style={{ color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Image size={18} /> Visualizador de Imagens de Análise
            </h4>
            <div className="cw-segmented" role="group" aria-label="Tipo de imagem de análise">
              <button
                type="button"
                className="cw-segmented-btn"
                aria-pressed={activeImageTab === 'official'}
                onClick={() => setActiveImageTab('official')}
              >
                Carta oficial
              </button>
              <button
                type="button"
                className="cw-segmented-btn"
                aria-pressed={activeImageTab === 'gabarito'}
                onClick={() => setActiveImageTab('gabarito')}
              >
                Gabarito com caixas
              </button>
            </div>
          </div>

          <div style={{ flexGrow: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'var(--paper)', borderRadius: '6px', padding: '12px', minHeight: '360px', overflow: 'hidden', border: '1px solid var(--rule)' }}>
            {activeImageTab === 'official' ? (
              effectiveDate ? (
                imageError ? (
                  <div style={{ color: 'var(--ink-muted)', textAlign: 'center', padding: '20px', maxWidth: '38ch' }}>
                    <AlertTriangle size={28} style={{ marginBottom: '8px', color: 'var(--warning)' }} />
                    <strong style={{ color: 'var(--ink)', display: 'block', marginBottom: '4px', fontSize: '0.9375rem' }}>
                      Carta indisponível
                    </strong>
                    <span style={{ fontSize: '0.875rem' }}>
                      A carta deste dia ({effectiveDate}) não está disponível nesta instalação.
                    </span>
                  </div>
                ) : (
                  <img
                    src={imageSrc || undefined}
                    alt={`Carta Sinótica INMET - ${effectiveDate}`}
                    onError={handleImageError}
                    onClick={() => imageSrc && setFullscreenImage(imageSrc)}
                    style={{ maxWidth: '100%', maxHeight: '420px', objectFit: 'contain', borderRadius: '6px', cursor: 'pointer' }}
                  />
                )
              ) : (
                <div style={{ color: 'var(--ink-muted)', fontSize: '0.875rem' }}>Selecione uma data para carregar a Carta Sinótica correspondente.</div>
              )
            ) : gabaritoError ? (
              <div role="status" style={{ color: 'var(--ink-muted)', textAlign: 'center', padding: '20px', fontSize: '0.875rem', maxWidth: '38ch' }}>
                O gabarito com caixas não está disponível nesta instalação.
              </div>
            ) : (
              <img
                src={asset('resultado_debug_inmet.jpg?v=2')}
                alt="Gabarito com caixas de detecção da IA"
                onClick={() => setFullscreenImage(asset('resultado_debug_inmet.jpg?v=2'))}
                style={{ maxWidth: '100%', maxHeight: '420px', objectFit: 'contain', borderRadius: '6px', cursor: 'pointer' }}
                onError={() => setGabaritoError(true)}
              />
            )}
          </div>
        </div>

      </div>

      {fullscreenImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Carta Sinótica Expandida"
          onClick={() => setFullscreenImage(null)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.85)', zIndex: 9999,
            display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'zoom-out'
          }}
        >
          <img
            src={fullscreenImage}
            style={{ maxWidth: '95%', maxHeight: '95%', objectFit: 'contain', borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.8)' }}
            alt="Carta Sinótica Expandida"
          />
          <button
            type="button"
            aria-label="Fechar imagem expandida"
            onClick={() => setFullscreenImage(null)}
            style={{ position: 'absolute', top: '20px', right: '30px', color: '#fff', fontSize: '2rem', fontWeight: 'bold', background: 'transparent', border: 'none', cursor: 'pointer' }}
          >
            &times;
          </button>
        </div>
      )}

      {/* Row 3: Statistics (Left) & Audit History (Right) */}
      <div className="responsive-grid-two-cols">

        {/* Statistical Overview (Scientific Publication Standards) */}
        <FigureFrame
          title="Qual a acurácia da IA entre os registros auditados?"
          caption={
            statistics.total > 0
              ? `N = ${fmtInt(statistics.total)} auditados (${fmtInt(statistics.correctCount)} acertos; IC 95% Wilson: ${fmtPct(statistics.ciLow, 1)}–${fmtPct(statistics.ciHigh, 1)}).`
              : 'Nenhum registro auditado no recorte atual.'
          }
          howToRead={
            <>
              A <GlossaryTerm term="acurácia">acurácia</GlossaryTerm> mede quantas vezes a IA concordou com a revisão humana. Na matriz (<GlossaryTerm term="observado vs previsto">observado vs previsto</GlossaryTerm>), a diagonal verde mostra acertos e as porcentagens somam 100% por linha. Regiões marcadas com * possuem amostra reduzida (n &lt; 30).
            </>
          }
          method="Intervalo de confiança de 95% calculado pelo método de Wilson (z = 1,96). As porcentagens da matriz de confusão são normalizadas por linha (total observado de cada massa)."
          exportSpec={
            statistics.total > 0
              ? {
                  description: 'acuracia_e_matriz_confusao',
                  n: statistics.total,
                  massesPresent: Object.keys(GLOSSARIO),
                  csvHeaders: [
                    { key: 'name', label: 'regiao' },
                    { key: 'macrotipo', label: 'macrotipo' },
                    { key: 'Total', label: 'n_auditados' },
                    { key: 'Acurácia', label: 'acuracia_pct', format: (v) => Number(Number(v).toFixed(2)) },
                    { key: 'ciLow', label: 'ic95_inf_pct', format: (v) => Number(Number(v).toFixed(2)) },
                    { key: 'ciHigh', label: 'ic95_sup_pct', format: (v) => Number(Number(v).toFixed(2)) }
                  ],
                  csvRows: statistics.regionAcc || []
                }
              : undefined
          }
        >
          {statistics.total === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', padding: '48px 0', textAlign: 'center' }}>
              Nenhum dado auditado disponível para gerar a análise estatística.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Totals line */}
              <div className="cw-totals-line">
                <div className="cw-total-field">
                  <span className="cw-total-label">Amostras auditadas (N)</span>
                  <span className="cw-total-val">{fmtInt(statistics.total)}</span>
                </div>
                <div className="cw-total-field">
                  <span className="cw-total-label">Acurácia entre auditados (IC 95%)</span>
                  <span className="cw-total-val">{fmtPct(statistics.accuracy, 1)}</span>
                  <span className="cw-total-sub">
                    {fmtInt(statistics.correctCount)}/{fmtInt(statistics.total)} · [{fmtPct(statistics.ciLow, 1)}–{fmtPct(statistics.ciHigh, 1)}]
                  </span>
                </div>
                <div className="cw-total-field">
                  <span className="cw-total-label"><GlossaryTerm term="divergência">Divergências</GlossaryTerm></span>
                  <span className="cw-total-val" style={{ color: 'var(--stamp)' }}>{fmtInt(statistics.errors)}</span>
                </div>
              </div>

              {/* Confusion Matrix Table with row % */}
              <div>
                <h5 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '0.875rem', fontWeight: 600 }}>Matriz de Confusão (Observado × Previsto — contagem e % por linha)</h5>
                <div className="premium-table-wrapper">
                  <table className="premium-table" style={{ fontSize: '0.8125rem' }}>
                    <thead>
                      <tr>
                        <th>Obs. \ Prev.</th>
                        {Object.keys(GLOSSARIO).map(m => (
                          <th key={m} style={{ textAlign: 'center' }}>{m}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(statistics.confusionMatrix).map(([actual, row]) => {
                        const rowSum = statistics.rowTotals[actual] || 0
                        return (
                          <tr key={actual}>
                            <td style={{ fontWeight: 700 }}>{actual} (n={rowSum})</td>
                            {Object.entries(row).map(([predicted, count]) => {
                              const isDiagonal = actual === predicted
                              const rowPct = rowSum > 0 ? fmtPct((count / rowSum) * 100, 1) : fmtPct(0, 1)
                              let cellBg = 'transparent'
                              if (count > 0) {
                                const opacity = statistics.maxMatrixVal > 0 ? (count / statistics.maxMatrixVal) * 0.45 + 0.1 : 0.12
                                cellBg = isDiagonal ? `rgba(21, 128, 61, ${opacity})` : `rgba(185, 28, 28, ${opacity})`
                              }
                              return (
                                <td
                                  key={predicted}
                                  className="num"
                                  style={{
                                    textAlign: 'center',
                                    backgroundColor: cellBg,
                                    fontWeight: count > 0 ? 600 : 400
                                  }}
                                >
                                  {count > 0 ? `${fmtInt(count)} (${rowPct})` : '0'}
                                </td>
                              )
                            })}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Accuracy by region with Wilson 95% CI ErrorBar */}
              <div style={{ height: '260px', marginTop: '8px' }} id="chart-acuracia-regiao">
                <h5 style={{ color: 'var(--text-primary)', marginBottom: '6px', fontSize: '0.875rem', fontWeight: 600 }}>
                  Acurácia por região geográfica (IC 95% Wilson)
                </h5>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={statistics.regionAcc} margin={{ top: 18, right: 12, left: -12, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke='var(--border)' />
                    <XAxis dataKey="label" stroke='var(--text-secondary)' fontSize={12} />
                    <YAxis stroke='var(--text-secondary)' fontSize={12} domain={[0, 100]} unit="%" />
                    <Tooltip
                      formatter={(val, _name, item) => [
                        `${fmtPct(Number(val), 1)} (IC 95%: ${fmtPct(item.payload.ciLow, 1)}–${fmtPct(item.payload.ciHigh, 1)}, n=${fmtInt(item.payload.Total)})`,
                        'Acurácia'
                      ]}
                      contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-primary)' }}
                    />
                    <Bar isAnimationActive={false} dataKey="Acurácia" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={24}>
                      <ErrorBar dataKey="ciError" width={6} strokeWidth={1.5} stroke="var(--ink)" />
                      <LabelList dataKey="Acurácia" position="top" fill='var(--text-primary)' fontSize={12} formatter={(val) => `${fmtNum(Number(val), 1)}%`} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {statistics.regionAcc.some((r) => r.smallSample) && (
                <div style={{ fontSize: '0.8125rem', color: 'var(--warning)' }}>
                  * Atenção: regiões com n &lt; 30 apresentam intervalo de confiança amplo; interprete com cautela.
                </div>
              )}
            </div>
          )}
        </FigureFrame>

        {/* Historical Audit Logs */}
        <div className="cw-surface" style={{ padding: '22px', display: 'flex', flexDirection: 'column' }}>
          <h4 style={{ color: 'var(--ink)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ScrollText size={18} /> Histórico de Auditorias e Correções
          </h4>
          {auditedRecords.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', padding: '60px 0', textAlign: 'center', margin: 'auto' }}>
              Nenhuma correção salva no banco de dados.
            </div>
          ) : (
            <div className="premium-table-wrapper" style={{ maxHeight: '420px', overflowY: 'auto', flexGrow: 1 }}>
              <table className="premium-table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Domínio climático</th>
                    <th>Massa IA</th>
                    <th>Massa Real</th>
                    <th>Resultado</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {auditedRecords.map(row => {
                    const iaCorrectVal = row.massa_de_ar_ia === row.massa_de_ar_final ? 'Sim' : 'Não'
                    return (
                      <tr key={`${row.data_exibicao}-${row.regiao}`}>
                        <td style={{ fontWeight: '600' }}>{row.data_exibicao}</td>
                        <td title={getDomainLabel(row.regiao)}>{getDomainShortLabel(row.regiao)}</td>
                        <td><MassBadge mass={row.massa_de_ar_ia} /></td>
                        <td><MassBadge mass={row.massa_de_ar_final} bold /></td>
                        <td>
                          <span className={`cw-stamp ${iaCorrectVal === 'Sim' ? 'cw-stamp--ok' : 'cw-stamp--error'}`}>
                            {iaCorrectVal === 'Sim' ? 'IA acertou' : 'Corrigido'}
                          </span>
                        </td>
                        <td>
                          <button
                            onClick={() => handleResetRecord(row.data_exibicao, row.regiao, row.massa_de_ar_ia)}
                            disabled={role === 'guest'}
                            title={role === 'guest' ? 'Visitantes não podem editar registros' : ''}
                            className="btn-destructive"
                            style={{ padding: '4px 10px', fontSize: '0.8125rem' }}
                          >
                            <Trash2 size={13} /> Resetar
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

    </div>
  )
}
