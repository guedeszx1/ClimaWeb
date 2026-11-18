import { getDomainLabel, getDomainShortLabel } from '../domain/climaticDomains.js'

export const CSV_BOM = '\uFEFF'
export const CSV_SEPARATOR = ','

/**
 * Escapes a single cell for RFC 4180 comma-separated CSV with decimal point.
 * Never mutates the input value.
 */
export function escapeCsvCell(val) {
  if (val === null || val === undefined) return ''
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : ''
  }
  if (typeof val === 'boolean') {
    return val ? 'true' : 'false'
  }
  const str = String(val)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/**
 * Normalizes a date string to ISO 8601 (YYYY-MM-DD) when possible.
 */
export function formatIsoDate(val) {
  if (val === null || val === undefined) return ''
  const str = String(val).trim()
  if (!str) return ''
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})/)
  if (isoMatch) return isoMatch[1]
  const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`
  return str
}

/**
 * Builds a UTF-8 BOM CSV string from headers and rows.
 * Separator: ',' (comma); decimal separator: '.' (point).
 * First row is always a comment-free header row.
 *
 * @param {Object} params
 * @param {Array<{ key: string, label: string, format?: (val: any, row: Object) => any }>} params.headers
 * @param {Array<Object>} params.rows
 * @returns {string}
 */
export function buildCsvString({ headers = [], rows = [] }) {
  const headerLine = headers.map((h) => escapeCsvCell(h.label)).join(CSV_SEPARATOR)
  const dataLines = rows.map((row) =>
    headers
      .map((h) => {
        const raw = row ? row[h.key] : undefined
        const formatted = h.format ? h.format(raw, row) : raw
        return escapeCsvCell(formatted)
      })
      .join(CSV_SEPARATOR)
  )
  return CSV_BOM + [headerLine, ...dataLines].join('\n')
}

export function slugifyFilenamePart(str) {
  if (!str) return ''
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

/**
 * Builds a standardized filename: climaweb_<secao>_<descricao>_<periodo>.<ext>
 */
export function buildExportFilename({
  section = 'painel',
  description = 'exportacao',
  period = '',
  ext = 'png'
} = {}) {
  const sec = slugifyFilenamePart(section) || 'painel'
  const desc = slugifyFilenamePart(description) || 'dados'
  const per = slugifyFilenamePart(period) || 'todo_periodo'
  const cleanExt = String(ext).replace(/^\./, '').toLowerCase() || 'png'
  return `climaweb_${sec}_${desc}_${per}.${cleanExt}`
}

/**
 * Formats active dashboard filters into a concise pt-BR summary string.
 */
export function formatActiveFiltersSummary(filters = {}) {
  const parts = []
  if (filters.startDate || filters.endDate) {
    parts.push(`Período: ${filters.startDate || '...'} a ${filters.endDate || '...'}`)
  }
  if (Array.isArray(filters.selectedYears) && filters.selectedYears.length > 0) {
    parts.push(`Anos: ${filters.selectedYears.join(', ')}`)
  }
  if (Array.isArray(filters.selectedSeasons) && filters.selectedSeasons.length > 0) {
    parts.push(`Estações: ${filters.selectedSeasons.join(', ')}`)
  }
  if (Array.isArray(filters.selectedRegions) && filters.selectedRegions.length > 0) {
    parts.push(
      `Domínios: ${filters.selectedRegions.map((r) => `${r} (${getDomainShortLabel(r)})`).join(', ')}`
    )
  }
  if (Array.isArray(filters.selectedMasses) && filters.selectedMasses.length > 0) {
    parts.push(`Massas: ${filters.selectedMasses.join(', ')}`)
  }
  if (Array.isArray(filters.selectedAuditStatuses) && filters.selectedAuditStatuses.length > 0) {
    parts.push(`Auditoria: ${filters.selectedAuditStatuses.join(', ')}`)
  }
  if (filters.onlyDivergent) {
    parts.push('Somente divergentes')
  }
  if (filters.textSearch && String(filters.textSearch).trim()) {
    parts.push(`Busca: "${String(filters.textSearch).trim()}"`)
  }
  return parts.length > 0 ? parts.join(' · ') : 'Sem filtros restritivos (recorte completo)'
}

/**
 * Builds the canonical CSV for filtered ClimaWeb records (ExploreSection / ClimaDashboard).
 * Includes ISO dates, unit-annotated headers where applicable, and never mutates input rows.
 */
export function buildClimaRecordsCsv(records = [], { useFinalClassification = true } = {}) {
  const headers = useFinalClassification
    ? [
        { key: 'data_exibicao', label: 'data_iso', format: formatIsoDate },
        { key: 'regiao', label: 'regiao' },
        { key: 'massa_de_ar_final', label: 'massa_de_ar_final' },
        { key: 'massa_de_ar_ia', label: 'massa_de_ar_ia' },
        { key: 'status_informacao', label: 'status_informacao' },
        { key: 'descricao', label: 'descricao' },
        { key: 'estacao', label: 'estacao' },
        { key: 'data_verificacao', label: 'data_verificacao_iso', format: formatIsoDate },
        { key: 'regiao', label: 'macrotipo', format: getDomainLabel }
      ]
    : [
        { key: 'data_exibicao', label: 'data_iso', format: formatIsoDate },
        { key: 'regiao', label: 'regiao' },
        { key: 'massa_de_ar_ia', label: 'massa_de_ar_ia' },
        { key: 'status_informacao', label: 'status_informacao' },
        { key: 'descricao', label: 'descricao' },
        { key: 'estacao', label: 'estacao' },
        { key: 'regiao', label: 'macrotipo', format: getDomainLabel }
      ]

  return buildCsvString({ headers, rows: records })
}
