import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getLegalDocInfo } from '../src/utils/legalDocs.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const legalDir = path.resolve(__dirname, '../src/content/legal')

if (!fs.existsSync(legalDir)) {
  console.warn('[check_legal] Aviso: diretório src/content/legal não encontrado.')
  process.exit(0)
}

const files = fs.readdirSync(legalDir).filter((f) => f.endsWith('.md')).sort()
if (files.length === 0) {
  console.warn('[check_legal] Aviso: nenhum arquivo .md encontrado em src/content/legal.')
  process.exit(0)
}

let warnings = 0
for (const file of files) {
  const slug = file.replace(/\.md$/, '')
  const raw = fs.readFileSync(path.join(legalDir, file), 'utf8')
  const info = getLegalDocInfo(slug, raw)

  if (info.status !== 'vigente' || info.versao === 'minuta') {
    console.warn(`[check_legal] AVISO ${file}: status="${info.status}", versao="${info.versao}"`)
    warnings++
  }
  if (info.placeholders.length > 0) {
    console.warn(`[check_legal] AVISO ${file}: placeholders pendentes -> ${info.placeholders.join(', ')}`)
    warnings++
  }
}

console.log(`[check_legal] Verificados ${files.length} documentos legais (${warnings} aviso(s)).`)
