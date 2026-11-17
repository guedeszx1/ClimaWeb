import { toPng } from 'html-to-image'
import { GLOSSARIO, normalizeMass } from '../constants/glossario'
import { renderChartToLightDataUrl, exportEChartSvg } from '../charts/exportEChart'
import { buildCsvString, buildExportFilename } from './csvExport'
import { fmtInt } from './format'

const LIGHT_VARS = {
  '--paper': '#F7F9FB',
  '--sheet': '#FFFFFF',
  '--rule': '#DCE3EA',
  '--rule-strong': '#A9B6C3',
  '--ink': '#0F1C2E',
  '--ink-muted': '#4A5A6C',
  '--accent': '#1B5FAA',
  '--accent-ink': '#FFFFFF',
  '--warm': '#C0392F',
  '--field-fill': '#EDF2F7',
  '--stamp': '#C0392F',
  '--success': '#166534',
  '--danger': '#C0392F',
  '--warning': '#92400E',
  '--bg-paper': '#F7F9FB',
  '--bg-surface': '#FFFFFF',
  '--bg-surface-alt': '#EDF2F7',
  '--bg-primary': '#F7F9FB',
  '--bg-secondary': '#EDF2F7',
  '--bg-card': '#FFFFFF',
  '--bg-card-alt': '#EDF2F7',
  '--hairline': '#DCE3EA',
  '--border': '#DCE3EA',
  '--border-light': '#A9B6C3',
  '--text-primary': '#0F1C2E',
  '--text-secondary': '#4A5A6C',
  '--text-muted': '#4A5A6C',
  '--primary': '#1B5FAA',
  '--primary-dark': '#1B5FAA',
  '--primary-muted': '#EDF2F7',
  '--font-sans': "'Geist Variable', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  '--font-mono': "'Geist Mono Variable', ui-monospace, SFMono-Regular, Menlo, monospace"
}

export function downloadBlobFile(content, filename, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function downloadCsvExport({ headers, rows, section, description, period }) {
  const csv = buildCsvString({ headers, rows })
  const filename = buildExportFilename({ section, description, period, ext: 'csv' })
  downloadBlobFile(csv, filename, 'text/csv;charset=utf-8;')
}

export async function exportFigureSvg({ chart, section, description, period }) {
  if (!chart || chart.isDisposed?.()) return
  const filename = buildExportFilename({ section, description, period, ext: 'svg' }).replace(/\.svg$/, '')
  await exportEChartSvg(chart, filename)
}

function createClimaWebBrandElement() {
  const wrap = document.createElement('div')
  wrap.style.display = 'inline-flex'
  wrap.style.alignItems = 'center'
  wrap.style.gap = '7px'

  const svgNS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(svgNS, 'svg')
  svg.setAttribute('viewBox', '0 0 64 64')
  svg.setAttribute('width', '20')
  svg.setAttribute('height', '20')
  svg.setAttribute('aria-hidden', 'true')
  svg.style.color = '#1B5FAA'

  const shapes = [
    ['path', { d: 'M12.45 55.60A46.0 46.0 0 0 1 61.21 16.11', fill: 'none', stroke: 'currentColor', 'stroke-width': '6.0', 'stroke-linecap': 'round' }],
    ['path', { d: 'M27.68 55.55A31.0 31.0 0 0 1 58.00 31.00', fill: 'none', stroke: 'currentColor', 'stroke-width': '3.6', 'stroke-linecap': 'round' }],
    ['path', { d: 'M41.83 56.75A17.0 17.0 0 0 1 56.22 45.09', fill: 'none', stroke: 'currentColor', 'stroke-width': '3.6', 'stroke-linecap': 'round' }],
    ['path', { d: 'M11.98 48.37L3.19 37.60L17.07 36.92Z', fill: 'currentColor', stroke: 'currentColor', 'stroke-width': '1.2', 'stroke-linejoin': 'round' }],
    ['path', { d: 'M23.18 28.96L20.24 15.37L32.92 21.07Z', fill: 'currentColor', stroke: 'currentColor', 'stroke-width': '1.2', 'stroke-linejoin': 'round' }],
    ['path', { d: 'M41.98 16.75L45.53 3.31L54.23 14.15Z', fill: 'currentColor', stroke: 'currentColor', 'stroke-width': '1.2', 'stroke-linejoin': 'round' }]
  ]
  shapes.forEach(([tag, attrs]) => {
    const el = document.createElementNS(svgNS, tag)
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v))
    svg.appendChild(el)
  })

  const word = document.createElement('span')
  word.textContent = 'ClimaWeb'
  word.style.fontFamily = "'Geist Variable', system-ui, sans-serif"
  word.style.fontWeight = '600'
  word.style.fontSize = '15px'
  word.style.letterSpacing = '-0.02em'
  word.style.color = '#0F1C2E'

  wrap.appendChild(svg)
  wrap.appendChild(word)
  return wrap
}

function buildLegendElement(massesPresent = []) {
  const normalized = Array.from(new Set(massesPresent.map((m) => normalizeMass(m)))).filter(
    (m) => GLOSSARIO[m]
  )
  if (normalized.length === 0) return null

  const box = document.createElement('div')
  box.style.marginTop = '16px'
  box.style.paddingTop = '12px'
  box.style.borderTop = '1px solid #DCE3EA'
  box.style.display = 'flex'
  box.style.flexWrap = 'wrap'
  box.style.gap = '8px 16px'
  box.style.alignItems = 'center'

  const label = document.createElement('span')
  label.textContent = 'Massas de ar:'
  label.style.fontSize = '11px'
  label.style.fontWeight = '600'
  label.style.color = '#4A5A6C'
  box.appendChild(label)

  normalized.forEach((key) => {
    const info = GLOSSARIO[key]
    const item = document.createElement('span')
    item.style.display = 'inline-flex'
    item.style.alignItems = 'center'
    item.style.gap = '6px'
    item.style.fontSize = '11px'
    item.style.color = '#0F1C2E'

    const swatch = document.createElement('span')
    swatch.style.display = 'inline-block'
    swatch.style.width = '10px'
    swatch.style.height = '10px'
    swatch.style.borderRadius = '2px'
    swatch.style.backgroundColor = info.cor
    swatch.style.flexShrink = '0'

    const text = document.createElement('span')
    text.textContent = `${key} — ${info.nome}`

    item.appendChild(swatch)
    item.appendChild(text)
    box.appendChild(item)
  })

  return box
}

/**
 * Exports a self-explanatory, light-themed PNG (>= 2x pixel ratio) with:
 * - ClimaWeb mark & generation timestamp
 * - Title, period, n, active filters summary
 * - Chart(s) or DOM content
 * - Air-mass colour legend (code + full name) for every colour present
 * - Synoptic glyph decode note when glyphs are present
 * - Source line (Dados: ClimaWeb / LCGEA-UnB[; INMET])
 */
export async function exportPublicationPng({
  section = 'Painel',
  description = 'figura',
  title = 'Figura ClimaWeb',
  period = '',
  n = null,
  filtersSummary = '',
  usesInmet = false,
  massesPresent = [],
  hasGlyphs = false,
  charts = null,
  domNode = null,
  width = 960
} = {}) {
  if (document.fonts?.ready) {
    await document.fonts.ready
  }

  const wrapper = document.createElement('div')
  wrapper.setAttribute('data-theme', 'light')
  wrapper.style.position = 'fixed'
  wrapper.style.left = '-12000px'
  wrapper.style.top = '0'
  wrapper.style.width = `${width}px`
  wrapper.style.backgroundColor = '#FFFFFF'
  wrapper.style.color = '#0F1C2E'
  wrapper.style.fontFamily = "'Geist Variable', system-ui, -apple-system, sans-serif"
  wrapper.style.padding = '28px 32px'
  wrapper.style.boxSizing = 'border-box'
  wrapper.style.zIndex = '-1'
  wrapper.style.pointerEvents = 'none'
  Object.entries(LIGHT_VARS).forEach(([k, v]) => wrapper.style.setProperty(k, v))

  try {
    // Top bar: Brand + Timestamp
    const topBar = document.createElement('div')
    topBar.style.display = 'flex'
    topBar.style.justifyContent = 'space-between'
    topBar.style.alignItems = 'center'
    topBar.style.marginBottom = '12px'
    topBar.style.paddingBottom = '10px'
    topBar.style.borderBottom = '1px solid #DCE3EA'

    topBar.appendChild(createClimaWebBrandElement())

    const now = new Date()
    const genStr = `${now.toLocaleDateString('pt-BR')} ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
    const genEl = document.createElement('span')
    genEl.textContent = `Seção: ${section} · Gerado em ${genStr}`
    genEl.style.fontSize = '11px'
    genEl.style.color = '#4A5A6C'
    genEl.style.fontFamily = "'Geist Mono Variable', ui-monospace, monospace"
    topBar.appendChild(genEl)
    wrapper.appendChild(topBar)

    // Title
    const titleEl = document.createElement('h2')
    titleEl.textContent = title
    titleEl.style.margin = '0 0 6px 0'
    titleEl.style.fontSize = '18px'
    titleEl.style.fontWeight = '600'
    titleEl.style.lineHeight = '1.25'
    titleEl.style.color = '#0F1C2E'
    wrapper.appendChild(titleEl)

    // Metadata strip
    const metaParts = []
    if (period) metaParts.push(`Período: ${period}`)
    if (n !== null && n !== undefined) metaParts.push(`n = ${fmtInt(n)}`)
    if (filtersSummary) metaParts.push(`Filtros: ${filtersSummary}`)
    if (metaParts.length > 0) {
      const metaEl = document.createElement('div')
      metaEl.textContent = metaParts.join(' · ')
      metaEl.style.fontSize = '12px'
      metaEl.style.color = '#4A5A6C'
      metaEl.style.marginBottom = '16px'
      metaEl.style.lineHeight = '1.4'
      wrapper.appendChild(metaEl)
    }

    // Body
    const body = document.createElement('div')
    body.style.width = '100%'
    const decodePromises = []

    if (Array.isArray(charts) && charts.length > 0) {
      const grid = document.createElement('div')
      grid.style.display = 'grid'
      grid.style.gridTemplateColumns = charts.length >= 3 ? 'repeat(2, 1fr)' : '1fr'
      grid.style.gap = '16px'

      charts.forEach((entry) => {
        if (!entry?.chart || entry.chart.isDisposed?.()) return
        const chartDom = entry.chart.getDom?.()
        const cw = entry.width || Math.min(896, Math.max(420, chartDom?.clientWidth || 880))
        const ch = entry.height || Math.max(240, chartDom?.clientHeight || 340)
        const dataUrl = renderChartToLightDataUrl(entry.chart, {
          type: 'png',
          width: cw,
          height: ch,
          pixelRatio: 3
        })
        if (!dataUrl) return

        const card = document.createElement('div')
        card.style.display = 'flex'
        card.style.flexDirection = 'column'
        card.style.gap = '6px'

        if (entry.label) {
          const sub = document.createElement('div')
          sub.textContent = entry.label
          sub.style.fontSize = '13px'
          sub.style.fontWeight = '600'
          sub.style.color = '#0F1C2E'
          card.appendChild(sub)
        }

        const img = document.createElement('img')
        img.src = dataUrl
        img.style.width = '100%'
        img.style.height = 'auto'
        img.style.display = 'block'
        if (img.decode) {
          decodePromises.push(img.decode().catch(() => {}))
        }
        card.appendChild(img)
        grid.appendChild(card)
      })
      body.appendChild(grid)
    } else if (domNode) {
      const clone = domNode.cloneNode(true)
      clone.querySelectorAll('.no-print, .no-export, .custom-tooltip, [role="tooltip"]').forEach((el) => el.remove())
      clone.querySelectorAll('.premium-table-wrapper').forEach((el) => {
        el.style.overflow = 'visible'
        el.style.maxHeight = 'none'
      })
      clone.style.width = '100%'
      clone.style.maxWidth = '100%'
      body.appendChild(clone)
    }

    wrapper.appendChild(body)

    // Air-mass colour legend
    const legendEl = buildLegendElement(massesPresent)
    if (legendEl) {
      wrapper.appendChild(legendEl)
    }

    // Glyph decode note
    if (hasGlyphs) {
      const glyphNote = document.createElement('div')
      glyphNote.textContent =
        'Glifo sinótico (OMM): Sup. esq. Temp. (°C) · Sup. dir. Pressão (hPa) · Inf. esq. Umidade (%) · Inf. dir. Precip. (mm) · Haste/barbelas: direção de origem e vel. vento (m/s; pena = 5 m/s, meia pena = 2,5 m/s).'
      glyphNote.style.marginTop = '10px'
      glyphNote.style.fontSize = '11px'
      glyphNote.style.color = '#4A5A6C'
      glyphNote.style.lineHeight = '1.4'
      wrapper.appendChild(glyphNote)
    }

    // Source line
    const footer = document.createElement('div')
    footer.style.marginTop = '12px'
    footer.style.paddingTop = '8px'
    footer.style.borderTop = '1px solid #DCE3EA'
    footer.style.display = 'flex'
    footer.style.justifyContent = 'space-between'
    footer.style.fontSize = '11px'
    footer.style.color = '#4A5A6C'

    const sourceEl = document.createElement('span')
    sourceEl.textContent = usesInmet
      ? 'Dados: ClimaWeb / LCGEA-UnB; INMET'
      : 'Dados: ClimaWeb / LCGEA-UnB'
    footer.appendChild(sourceEl)

    const licenceEl = document.createElement('span')
    licenceEl.textContent = 'Atlas Sinótico do Brasil'
    footer.appendChild(licenceEl)
    wrapper.appendChild(footer)

    document.body.appendChild(wrapper)
    await Promise.all(decodePromises)
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

    const pngUrl = await toPng(wrapper, {
      backgroundColor: '#FFFFFF',
      pixelRatio: 2,
      cacheBust: true,
      width: wrapper.offsetWidth,
      height: wrapper.offsetHeight,
      // The wrapper lives off-screen; the clone must be drawn at the origin or the PNG comes out blank.
      style: { position: 'static', left: '0', top: '0', zIndex: 'auto' }
    })

    const filename = buildExportFilename({ section, description, period, ext: 'png' })
    const link = document.createElement('a')
    link.download = filename
    link.href = pngUrl
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  } finally {
    wrapper.remove()
  }
}
