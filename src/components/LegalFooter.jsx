import { Link } from 'react-router-dom'
import { getLegalDocInfo } from '../utils/legalDocs'

const legalFiles = import.meta.glob('../content/legal/*.md', {
  query: '?raw',
  import: 'default',
  eager: true
})

function resolveLegalVersion() {
  const priv = getLegalDocInfo('privacidade', legalFiles['../content/legal/privacidade.md'])
  if (priv.status === 'vigente' && priv.versao && priv.versao !== 'minuta') {
    return `Versão de ${priv.versao}`
  }
  return priv.versao && priv.versao !== 'minuta' ? `Versão ${priv.versao} (minuta)` : 'Minuta em revisão'
}

const LEGAL_VERSION = resolveLegalVersion()

const LEGAL_LINKS = [
  { to: '/legal/privacidade', label: 'Privacidade' },
  { to: '/legal/termos', label: 'Termos de Uso' },
  { to: '/legal/cookies', label: 'Preferências de cookies' },
  { to: '/legal/transparencia-ia', label: 'Transparência de IA' },
  { to: '/legal/licencas', label: 'Licenças' },
  { to: '/legal/seguranca', label: 'Segurança' }
]

export default function LegalFooter() {
  return (
    <footer
      className="no-print"
      style={{
        borderTop: '1px solid var(--rule)',
        background: 'var(--sheet)',
        padding: '18px 0',
        marginTop: 'auto'
      }}
    >
      <div
        className="cw-container"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px 24px',
          fontSize: '0.8125rem',
          color: 'var(--ink-muted)'
        }}
      >
        <nav aria-label="Documentos legais e governança" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 18px' }}>
          {LEGAL_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              style={{ color: 'var(--ink-muted)', textDecoration: 'underline', textUnderlineOffset: '3px' }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', alignItems: 'center' }}>
          <span>Rafael Guedes · LCGEA / UnB</span>
          <span className="tabular-nums">{LEGAL_VERSION}</span>
        </div>
      </div>
    </footer>
  )
}
