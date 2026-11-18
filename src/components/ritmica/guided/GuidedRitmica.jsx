import { useEffect, useState } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, Compass, X } from 'lucide-react'
import { GUIDED_STEPS } from './guidedSteps'
import './guided.css'

export default function GuidedRitmica({ onHighlightPanels, onClose }) {
  const [stepIdx, setStepIdx] = useState(0)
  const [answers, setAnswers] = useState({})

  const step = GUIDED_STEPS[stepIdx]
  const selectedOptId = answers[step.id] || ''
  const selectedOpt = step.opcoes.find((o) => o.id === selectedOptId) || null

  useEffect(() => {
    onHighlightPanels?.(step.panelIds)
  }, [step, onHighlightPanels])

  useEffect(() => {
    return () => {
      onHighlightPanels?.([])
    }
  }, [onHighlightPanels])

  const handleSelectOption = (optId) => {
    setAnswers((prev) => ({ ...prev, [step.id]: optId }))
  }

  return (
    <section className="ritmica-guided-panel" aria-label="Análise rítmica guiada">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '0.9375rem', color: 'var(--ink)' }}>
          <Compass size={16} />
          <span>Leitura guiada (método de Monteiro)</span>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={onClose}
          aria-label="Fechar análise guiada"
          style={{ padding: '4px 10px', fontSize: '0.8125rem' }}
        >
          <X size={14} /> Encerrar guia
        </button>
      </div>

      <div className="ritmica-guided-stepper" role="tablist" aria-label="Passos da análise guiada">
        {GUIDED_STEPS.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            className="ritmica-guided-step-btn"
            aria-current={idx === stepIdx ? 'step' : undefined}
            onClick={() => setStepIdx(idx)}
          >
            {s.numero}. {s.titulo}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <p style={{ fontSize: '0.875rem', color: 'var(--ink)', lineHeight: 1.55, maxWidth: '72ch' }}>
          {step.orientacao}
        </p>

        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--ink)' }}>
          Checagem: {step.pergunta}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {step.opcoes.map((opt) => {
            const isSelected = selectedOptId === opt.id
            const stateClass = isSelected
              ? opt.correta
                ? 'is-correct'
                : 'is-wrong'
              : ''
            return (
              <button
                key={opt.id}
                type="button"
                className={`ritmica-guided-option ${stateClass}`}
                aria-pressed={isSelected}
                onClick={() => handleSelectOption(opt.id)}
              >
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                  {opt.id.toUpperCase()})
                </span>
                <span>{opt.texto}</span>
              </button>
            )
          })}
        </div>

        {selectedOpt && (
          <div
            role="status"
            aria-live="polite"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              padding: '8px 10px',
              borderRadius: 'var(--radius)',
              background: 'var(--sheet)',
              border: `1px solid ${selectedOpt.correta ? 'var(--success)' : 'var(--warm)'}`,
              fontSize: '0.8125rem',
              color: selectedOpt.correta ? 'var(--success)' : 'var(--warm)'
            }}
          >
            <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              {selectedOpt.correta
                ? step.explicacao
                : 'Não exatamente — observe novamente o painel destacado no gráfico e tente outra opção.'}
            </span>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', paddingTop: '6px', borderTop: '1px solid var(--rule)' }}>
        <button
          type="button"
          className="btn-secondary"
          disabled={stepIdx === 0}
          onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          style={{ padding: '6px 12px', fontSize: '0.8125rem' }}
        >
          <ChevronLeft size={14} /> Anterior
        </button>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
          {stepIdx + 1} / {GUIDED_STEPS.length}
        </span>
        <button
          type="button"
          className="btn-primary"
          disabled={stepIdx === GUIDED_STEPS.length - 1}
          onClick={() => setStepIdx((i) => Math.min(GUIDED_STEPS.length - 1, i + 1))}
          style={{ padding: '6px 12px', fontSize: '0.8125rem' }}
        >
          Próximo <ChevronRight size={14} />
        </button>
      </div>
    </section>
  )
}
