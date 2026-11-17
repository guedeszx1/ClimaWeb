import { useEffect, useRef, useState } from 'react'

export default function SaveAnalysisModal({ isSaving, errorMsg, onClose, onSubmit }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const titleInputRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    titleInputRef.current?.focus()
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!title) return
    onSubmit({ title, description })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-analysis-title"
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10000,
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        backgroundColor: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(12px)', padding: '20px'
      }}
    >
      <div className="cw-surface" style={{ padding: '30px', width: '100%', maxWidth: '400px', background: 'var(--bg-surface)' }}>
        <h3 id="save-analysis-title" style={{ fontSize: '1.2rem', marginBottom: '16px', color: 'var(--text-primary)' }}>Salvar Análise Atual</h3>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
          Dê um nome para salvar os filtros atuais (Ano, Região, etc) e acessá-los rapidamente pelo seu perfil depois.
        </p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label htmlFor="save-analysis-name" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Título da Análise</label>
            <input
              ref={titleInputRef}
              id="save-analysis-name"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="premium-input"
              placeholder="Ex: Seca no NE 2023"
              style={{ width: '100%', padding: '10px', marginTop: '4px' }}
            />
          </div>
          <div>
            <label htmlFor="save-analysis-desc" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Descrição Breve (Opcional)</label>
            <input
              id="save-analysis-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="premium-input"
              placeholder="Ex: Avaliação de massas secas..."
              style={{ width: '100%', padding: '10px', marginTop: '4px' }}
            />
          </div>
          {errorMsg && (
            <div role="alert" style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>
              {errorMsg}
            </div>
          )}
          <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={onClose} className="btn-secondary" style={{ flex: 1, padding: '10px' }}>Cancelar</button>
            <button type="submit" disabled={isSaving} className="btn-primary" style={{ flex: 1, padding: '10px' }}>
              {isSaving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
