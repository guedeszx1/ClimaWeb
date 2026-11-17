import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAnalyticsConfig, isAnalyticsConfigured, syncAnalyticsWithConsent } from '../privacy/analytics'
import { needsConsent, onChange, setConsent } from '../privacy/consent'
import { getCurrentConsentVersion } from '../privacy/policyVersion'

export default function CookieBanner() {
  const config = getAnalyticsConfig()
  const configured = isAnalyticsConfigured()
  const consentVersion = getCurrentConsentVersion()
  const [visible, setVisible] = useState(() => configured && needsConsent(consentVersion))
  const [announcement, setAnnouncement] = useState(() =>
    configured && needsConsent(consentVersion)
      ? 'Aviso de preferências de cookies e métricas de acesso exibido.'
      : ''
  )
  const headingRef = useRef(null)
  const prevFocusRef = useRef(null)

  useEffect(() => {
    if (!configured) return undefined
    const unsub = onChange(() => {
      const show = needsConsent(consentVersion)
      setVisible(show)
      if (show) {
        setAnnouncement('Aviso de preferências de cookies e métricas de acesso exibido.')
      }
      syncAnalyticsWithConsent()
    })
    return unsub
  }, [configured, consentVersion])

  useEffect(() => {
    if (!visible) return undefined
    prevFocusRef.current = document.activeElement
    headingRef.current?.focus()

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setVisible(false)
        setAnnouncement('Aviso fechado para esta sessão.')
        prevFocusRef.current?.focus?.()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible])

  if (!configured || !visible) {
    return announcement ? (
      <div className="sr-only" role="status" aria-live="polite" style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
        {announcement}
      </div>
    ) : null
  }

  const closeAndRestoreFocus = (msg) => {
    setVisible(false)
    setAnnouncement(msg)
    prevFocusRef.current?.focus?.()
  }

  const handleAccept = () => {
    setConsent({ metricas: true }, { version: consentVersion })
    syncAnalyticsWithConsent()
    closeAndRestoreFocus('Métricas de acesso aceitas.')
  }

  const handleRefuse = () => {
    setConsent({ metricas: false }, { version: consentVersion })
    syncAnalyticsWithConsent(undefined, { reloadOnRevoke: true })
    closeAndRestoreFocus('Métricas de acesso recusadas.')
  }

  const isGa4 = config?.provider === 'ga4'
  const providerCopy = isGa4
    ? 'Com a sua permissão, podemos ativar métricas de acesso (Google Analytics 4) com identificadores pseudônimos e transferência de dados ao Google.'
    : 'Com a sua permissão, podemos registrar métricas agregadas de acesso sem identificação pessoal.'

  return (
    <aside
      role="region"
      aria-label="Preferências de cookies e métricas de acesso"
      aria-live="polite"
      className="cw-surface no-print"
      style={{
        position: 'fixed',
        bottom: '16px',
        left: '16px',
        right: '16px',
        maxWidth: '760px',
        margin: '0 auto',
        padding: '16px 20px',
        zIndex: 900,
        boxShadow: '0 8px 24px rgba(15, 28, 46, 0.14)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}
    >
      <div style={{ fontSize: '0.875rem', color: 'var(--ink)', lineHeight: 1.5 }}>
        <strong ref={headingRef} tabIndex={-1} style={{ outline: 'none' }}>
          Armazenamento e métricas de acesso.
        </strong>{' '}
        O ClimaWeb utiliza armazenamento estritamente necessário para tema, sessão e cache local. {providerCopy}{' '}
        <Link to="/legal/cookies" style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
          Personalizar
        </Link>
        {' · '}
        <Link to="/legal/privacidade" style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
          Privacidade
        </Link>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={handleRefuse}
          className="btn-secondary"
          style={{ minHeight: '44px', padding: '8px 16px', fontSize: '0.875rem', fontWeight: 600 }}
        >
          Recusar
        </button>
        <button
          type="button"
          onClick={handleAccept}
          className="btn-secondary"
          style={{ minHeight: '44px', padding: '8px 16px', fontSize: '0.875rem', fontWeight: 600 }}
        >
          Aceitar métricas
        </button>
      </div>
    </aside>
  )
}
