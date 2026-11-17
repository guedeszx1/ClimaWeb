import { useState } from 'react'
import { HelpCircle } from 'lucide-react'

const TERMS = {
  'massa de ar': 'Grande volume de ar com temperatura e umidade relativamente homogêneas adquiridas na região de origem.',
  'carta sinótica': 'Mapa meteorológico de superfície com isóbaras, frentes e sistemas de pressão elaborado pelo INMET.',
  'frente fria': 'Zona de transição onde uma massa de ar frio avança sobre uma massa mais quente, elevando o ar úmido.',
  'acurácia': 'Proporção de registros auditados em que a classificação da IA coincidiu com a revisão humana.',
  'observado vs previsto': 'Comparação entre a massa validada pelo especialista (observado) e a classificação inicial da IA (previsto).',
  'divergência': 'Caso em que a auditoria humana alterou a massa de ar atribuída pela IA.',
  'região-dia': 'Unidade básica do banco: combinação de uma macrorregião brasileira em uma data específica.',
  'UTC': 'Tempo Universal Coordenado (00h–23h UTC), padrão adotado para agregar os dias das estações INMET.'
}

export default function GlossaryTerm({ term, children }) {
  const [open, setOpen] = useState(false)
  const definition = TERMS[term]
  if (!definition) return <span>{children || term}</span>

  return (
    <span style={{ position: 'relative', display: 'inline-block' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        title={definition}
        style={{
          background: 'transparent',
          border: 'none',
          borderBottom: '1px dotted var(--ink-muted)',
          color: 'inherit',
          font: 'inherit',
          padding: 0,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '3px',
          cursor: 'pointer'
        }}
      >
        <span>{children || term}</span>
        <HelpCircle size={12} style={{ color: 'var(--ink-muted)', flexShrink: 0 }} />
      </button>
      {open && (
        <span
          role="note"
          style={{
            display: 'block',
            marginTop: '4px',
            padding: '6px 8px',
            borderRadius: '4px',
            background: 'var(--bg-surface-alt)',
            border: '1px solid var(--hairline)',
            color: 'var(--ink)',
            fontSize: '0.8125rem',
            lineHeight: 1.4,
            maxWidth: '300px'
          }}
        >
          {definition}
        </span>
      )}
    </span>
  )
}
