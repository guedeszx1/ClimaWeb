const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/
const PLACEHOLDER_RE = /\[[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9_/\s-]{3,}\]/g

export function parseFrontmatter(raw) {
  const text = String(raw || '')
  const match = text.match(FRONTMATTER_RE)
  if (!match) {
    return { meta: {}, body: text }
  }
  const meta = {}
  match[1].split(/\r?\n/).forEach((line) => {
    const idx = line.indexOf(':')
    if (idx === -1) return
    const key = line.slice(0, idx).trim().toLowerCase()
    const val = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '')
    if (key) meta[key] = val
  })
  return { meta, body: text.slice(match[0].length) }
}

export function findPlaceholders(text) {
  const matches = String(text || '').match(PLACEHOLDER_RE)
  return matches ? Array.from(new Set(matches)) : []
}

export function getLegalDocInfo(slug, raw) {
  const { meta, body } = parseFrontmatter(raw)
  const placeholders = findPlaceholders(body)
  const status = meta.status === 'vigente' ? 'vigente' : 'minuta'
  const versao = meta.versao || 'minuta'
  const isDraft = !raw || status !== 'vigente' || placeholders.length > 0
  return {
    slug,
    versao,
    status,
    placeholders,
    hasPlaceholders: placeholders.length > 0,
    isDraft,
    body
  }
}
