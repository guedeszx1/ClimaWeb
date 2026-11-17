export default function MethodNote({ howToRead, method }) {
  if (!howToRead && !method) return null

  return (
    <div className="cw-figure-disclosures">
      {howToRead && (
        <details style={{ flex: '1 1 260px' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--accent)' }}>Como ler</summary>
          <p style={{ marginTop: '6px', lineHeight: 1.5 }}>{howToRead}</p>
        </details>
      )}
      {method && (
        <details style={{ flex: '1 1 260px' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--accent)' }}>Método</summary>
          <p style={{ marginTop: '6px', lineHeight: 1.5 }}>{method}</p>
        </details>
      )}
    </div>
  )
}
