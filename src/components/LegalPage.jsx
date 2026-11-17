import { Fragment, useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Shield } from 'lucide-react'
import { getLegalDocInfo } from '../utils/legalDocs'
import { getConsent, onChange, revokeConsent, setConsent } from '../privacy/consent'
import { isAnalyticsConfigured, syncAnalyticsWithConsent } from '../privacy/analytics'
import { getCurrentConsentVersion } from '../privacy/policyVersion'
import Logo from './brand/Logo'
import LegalFooter from './LegalFooter'

const legalFiles = import.meta.glob('../content/legal/*.md', {
  query: '?raw',
  import: 'default',
  eager: true
})

const LEGAL_DOCS = [
  { slug: 'privacidade', title: 'Política de Privacidade' },
  { slug: 'termos', title: 'Termos de Uso' },
  { slug: 'cookies', title: 'Cookies e Armazenamento Local' },
  { slug: 'transparencia-ia', title: 'Transparência de Inteligência Artificial' },
  { slug: 'licencas', title: 'Licenças e Dados de Terceiros' },
  { slug: 'seguranca', title: 'Segurança e Divulgação Responsável' }
]

function isSafeHref(href) {
  if (!href) return false
  const trimmed = href.trim()
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:')
  )
}

function renderInline(text, keyPrefix) {
  const nodes = []
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
  let lastIndex = 0
  let match
  let idx = 0

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    const key = `${keyPrefix}-${idx++}`
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>)
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.85em',
            background: 'var(--field-fill)',
            padding: '1px 5px',
            borderRadius: '4px'
          }}
        >
          {token.slice(1, -1)}
        </code>
      )
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (linkMatch && isSafeHref(linkMatch[2])) {
        const [, label, url] = linkMatch
        if (url.startsWith('/')) {
          nodes.push(
            <Link key={key} to={url} style={{ color: 'var(--accent)' }}>
              {label}
            </Link>
          )
        } else {
          nodes.push(
            <a key={key} href={url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>
              {label}
            </a>
          )
        }
      } else {
        nodes.push(token)
      }
    }
    lastIndex = pattern.lastIndex
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }
  return nodes
}

function SafeMarkdown({ source }) {
  const blocks = useMemo(() => {
    const lines = String(source || '').replace(/\r\n/g, '\n').split('\n')
    const out = []
    let i = 0

    while (i < lines.length) {
      const line = lines[i]
      if (!line.trim()) {
        i++
        continue
      }

      if (line.trim().startsWith('```')) {
        const codeLines = []
        i++
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i])
          i++
        }
        i++
        out.push({ type: 'code', text: codeLines.join('\n') })
        continue
      }

      const hMatch = line.match(/^(#{1,3})\s+(.*)$/)
      if (hMatch) {
        out.push({ type: 'heading', level: hMatch[1].length, text: hMatch[2] })
        i++
        continue
      }

      if (/^---+$/.test(line.trim())) {
        out.push({ type: 'hr' })
        i++
        continue
      }

      if (line.startsWith('> ')) {
        const quoteLines = []
        while (i < lines.length && lines[i].startsWith('> ')) {
          quoteLines.push(lines[i].slice(2))
          i++
        }
        out.push({ type: 'quote', text: quoteLines.join(' ') })
        continue
      }

      if (/^[-*]\s+/.test(line)) {
        const items = []
        while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^[-*]\s+/, ''))
          i++
        }
        out.push({ type: 'ul', items })
        continue
      }

      if (/^\d+\.\s+/.test(line)) {
        const items = []
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\d+\.\s+/, ''))
          i++
        }
        out.push({ type: 'ol', items })
        continue
      }

      if (line.trim().startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|/.test(lines[i + 1].trim())) {
        const parseRow = (r) => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
        const headers = parseRow(line)
        i += 2
        const rows = []
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(parseRow(lines[i]))
          i++
        }
        out.push({ type: 'table', headers, rows })
        continue
      }

      const paraLines = []
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].match(/^(#{1,3})\s+/) &&
        !lines[i].startsWith('> ') &&
        !/^[-*]\s+/.test(lines[i]) &&
        !/^\d+\.\s+/.test(lines[i]) &&
        !/^---+$/.test(lines[i].trim()) &&
        !lines[i].trim().startsWith('```')
      ) {
        paraLines.push(lines[i].trim())
        i++
      }
      out.push({ type: 'p', text: paraLines.join(' ') })
    }

    return out
  }, [source])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', color: 'var(--ink)', lineHeight: 1.65 }}>
      {blocks.map((b, idx) => {
        if (b.type === 'heading') {
          const Tag = b.level === 1 ? 'h1' : b.level === 2 ? 'h2' : 'h3'
          const fontSize = b.level === 1 ? '1.5rem' : b.level === 2 ? '1.18rem' : '1.02rem'
          return (
            <Tag key={idx} style={{ fontSize, marginTop: idx === 0 ? 0 : '8px', color: 'var(--ink)' }}>
              {renderInline(b.text, `h-${idx}`)}
            </Tag>
          )
        }
        if (b.type === 'hr') {
          return <hr key={idx} style={{ border: 'none', borderTop: '1px solid var(--rule)', margin: '6px 0' }} />
        }
        if (b.type === 'quote') {
          return (
            <blockquote
              key={idx}
              style={{
                borderLeft: '2px solid var(--accent)',
                paddingLeft: '12px',
                color: 'var(--ink-muted)',
                fontSize: '0.9375rem'
              }}
            >
              {renderInline(b.text, `q-${idx}`)}
            </blockquote>
          )
        }
        if (b.type === 'code') {
          return (
            <pre
              key={idx}
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.8125rem',
                background: 'var(--paper)',
                border: '1px solid var(--rule)',
                borderRadius: '6px',
                padding: '12px',
                overflowX: 'auto'
              }}
            >
              {b.text}
            </pre>
          )
        }
        if (b.type === 'table') {
          return (
            <div key={idx} className="premium-table-wrapper">
              <table className="premium-table">
                <thead>
                  <tr>
                    {b.headers.map((h, hi) => (
                      <th key={hi}>{renderInline(h, `th-${idx}-${hi}`)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {b.rows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci}>{renderInline(cell, `td-${idx}-${ri}-${ci}`)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
        if (b.type === 'ul' || b.type === 'ol') {
          const ListTag = b.type
          return (
            <ListTag key={idx} style={{ paddingLeft: '22px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {b.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInline(item, `li-${idx}-${itemIdx}`)}</li>
              ))}
            </ListTag>
          )
        }
        return (
          <p key={idx} className="cw-prose">
            {renderInline(b.text, `p-${idx}`)}
          </p>
        )
      })}
    </div>
  )
}

function CookiePreferencesPanel() {
  const analyticsConfigured = isAnalyticsConfigured()
  const consentVersion = getCurrentConsentVersion()
  const [consent, setConsentState] = useState(() => getConsent())
  const [savedNotice, setSavedNotice] = useState('')

  useEffect(() => {
    return onChange((next) => setConsentState(next))
  }, [])

  const handleToggle = (nextMetricas) => {
    const updated = setConsent({ metricas: nextMetricas }, { version: consentVersion })
    setConsentState(updated)
    syncAnalyticsWithConsent(undefined, { reloadOnRevoke: !nextMetricas })
    setSavedNotice(nextMetricas ? 'Métricas de acesso ativadas.' : 'Métricas de acesso desativadas.')
  }

  const handleRevoke = () => {
    const updated = revokeConsent({ version: consentVersion })
    setConsentState(updated)
    syncAnalyticsWithConsent(undefined, { reloadOnRevoke: true })
    setSavedNotice('Consentimento revogado. Nenhuma métrica será enviada.')
  }

  return (
    <section className="cw-surface" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }} aria-label="Preferências de cookies e armazenamento">
      <h2 style={{ fontSize: '1.15rem', color: 'var(--ink)' }}>Preferências de cookies e métricas</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', paddingBottom: '10px', borderBottom: '1px solid var(--rule)' }}>
          <div>
            <strong style={{ fontSize: '0.9375rem', color: 'var(--ink)' }}>Estritamente necessários</strong>
            <p style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>Tema visual, sessão autenticada e cache temporário de consultas.</p>
          </div>
          <span className="cw-stamp cw-stamp--ok">Sempre ativo</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <strong style={{ fontSize: '0.9375rem', color: 'var(--ink)' }}>Métricas de acesso</strong>
            <p style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
              {analyticsConfigured
                ? 'Medição agregada de páginas visitadas para melhoria contínua da plataforma.'
                : 'Nenhum provedor de métricas está configurado nesta instalação.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleToggle(false)}
              aria-pressed={!consent.metricas}
              className={!consent.metricas ? 'btn-primary' : 'btn-secondary'}
              style={{ minHeight: '44px', padding: '8px 14px', fontSize: '0.8125rem' }}
            >
              Recusar
            </button>
            <button
              type="button"
              onClick={() => handleToggle(true)}
              disabled={!analyticsConfigured}
              aria-pressed={consent.metricas}
              className={consent.metricas ? 'btn-primary' : 'btn-secondary'}
              style={{ minHeight: '44px', padding: '8px 14px', fontSize: '0.8125rem' }}
            >
              Aceitar métricas
            </button>
            {consent.metricas && (
              <button
                type="button"
                onClick={handleRevoke}
                className="btn-destructive"
                style={{ minHeight: '44px', padding: '8px 14px', fontSize: '0.8125rem' }}
              >
                Revogar
              </button>
            )}
          </div>
        </div>
      </div>

      {savedNotice && (
        <div role="status" style={{ fontSize: '0.8125rem', color: 'var(--success)' }}>
          {savedNotice}
        </div>
      )}
    </section>
  )
}

export default function LegalPage() {
  const { slug = 'privacidade' } = useParams()
  const activeDoc = LEGAL_DOCS.find((d) => d.slug === slug) || LEGAL_DOCS[0]
  const rawMd = legalFiles[`../content/legal/${activeDoc.slug}.md`]
  const docInfo = getLegalDocInfo(activeDoc.slug, rawMd)

  return (
    <div className="cw-shell">
      <header className="cw-header">
        <div className="cw-container cw-header-inner">
          <Link to="/dashboard" className="cw-wordmark" aria-label="ClimaWeb">
            <Logo size={24} />
          </Link>
          <Link to="/dashboard" className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8125rem', textDecoration: 'none' }}>
            <ArrowLeft size={14} /> Voltar ao painel
          </Link>
        </div>
      </header>

      <main className="cw-main">
        <div className="cw-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <nav aria-label="Documentos legais" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {LEGAL_DOCS.map((doc) => (
              <NavLink
                key={doc.slug}
                to={`/legal/${doc.slug}`}
                className={({ isActive }) => (isActive ? 'btn-primary' : 'btn-secondary')}
                style={{ padding: '6px 12px', fontSize: '0.8125rem', textDecoration: 'none' }}
              >
                {doc.title}
              </NavLink>
            ))}
          </nav>

          {docInfo.isDraft && (
            <div
              role="status"
              className="cw-surface"
              style={{
                padding: '12px 16px',
                borderColor: 'var(--warning)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '0.875rem'
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--warning)', fontWeight: 600 }}>
                <AlertTriangle size={16} /> Minuta em revisão — não vigente
              </span>
              <span className="tabular-nums" style={{ color: 'var(--ink-muted)', fontSize: '0.8125rem' }}>
                Versão: {docInfo.versao}
                {docInfo.hasPlaceholders ? ` · ${docInfo.placeholders.length} campo(s) pendente(s)` : ''}
              </span>
            </div>
          )}

          <article className="cw-surface" style={{ padding: '28px' }}>
            {rawMd ? (
              <SafeMarkdown source={docInfo.body} />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', color: 'var(--ink-muted)' }}>
                <h1 style={{ fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Shield size={20} color="var(--accent)" /> {activeDoc.title}
                </h1>
                <p className="cw-prose">
                  Minuta documental em preparação para esta instalação (<code style={{ fontFamily: 'var(--font-mono)' }}>src/content/legal/{activeDoc.slug}.md</code>).
                </p>
                <Fragment>
                  <p style={{ fontSize: '0.875rem' }}>
                    O ClimaWeb é uma plataforma acadêmica e gratuita da Universidade de Brasília (LCGEA / UnB) para análise sinótica de massas de ar.
                  </p>
                </Fragment>
              </div>
            )}
          </article>

          {activeDoc.slug === 'cookies' && <CookiePreferencesPanel />}
        </div>
      </main>

      <LegalFooter />
    </div>
  )
}
