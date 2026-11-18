import echarts from '../../charts/echartsSetup'
import { FONT_SANS, buildChartTheme } from '../../charts/chartTheme'
import { GLOSSARIO } from '../../constants/glossario'
import { buildCsvString, buildExportFilename, formatIsoDate } from '../../utils/csvExport'
import { downloadBlobFile } from '../../utils/exportHelpers'
import { fmtInt, fmtNum } from '../../utils/format'
import { buildRitmicaEChartOption } from './ritmicaEChartSpec'
import {
  PANELS_CONFIG,
  WIND_CALM_COLOR,
  WIND_SECTORS,
  buildCompassRoseSvgMarkup,
  formatDateBr
} from './ritmicaConstants'

const escapeXml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

const ABNT_MONTHS = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.']

export function buildAbntCitation({ station, startDate, endDate }) {
  const now = new Date()
  const day = now.getDate()
  const month = ABNT_MONTHS[now.getMonth()] || ''
  const year = now.getFullYear()
  const accessDate = `${day} ${month} ${year}`

  const nome = station?.nome || station?.cod || 'Estação INMET'
  const cod = station?.cod || '—'
  const uf = station?.uf || '—'
  const period = startDate && endDate ? `${formatDateBr(startDate)} a ${formatDateBr(endDate)}` : 'período selecionado'
  const href = typeof window !== 'undefined' ? window.location?.href || '' : ''
  const isPublicUrl = /^https?:\/\/(?!localhost\b|127\.0\.0\.1\b)/i.test(href)
  const urlPart = isPublicUrl ? ` Disponível em: ${href}.` : ''

  return `CLIMAWEB (LCGEA/UnB); INSTITUTO NACIONAL DE METEOROLOGIA (INMET). Análise rítmica da estação automática ${nome} (${cod}/${uf}), período de ${period}. Brasília: UnB/LCGEA, ${year}.${urlPart} Acesso em: ${accessDate}.`
}

function decodeSvgDataUrl(svgDataUrl) {
  const commaIdx = svgDataUrl.indexOf(',')
  const encoded = commaIdx >= 0 ? svgDataUrl.slice(commaIdx + 1) : svgDataUrl
  if (svgDataUrl.includes(';base64')) {
    const binary = atob(encoded)
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    return new TextDecoder('utf-8').decode(bytes)
  }
  return decodeURIComponent(encoded)
}

export function exportRitmicaCsv({
  series = [],
  station,
  startDate,
  endDate,
  enabledPanels = {},
  compareSeries = [],
  compareStation = null,
  compareLabel = ''
}) {
  if (!series.length) return

  const hasCompare = Array.isArray(compareSeries) && compareSeries.length > 0
  const validDaysMain = series.filter((d) => d.n_h !== null && d.n_h > 0).length
  const periodLabel = `${startDate} a ${endDate}`

  const headers = [
    ...(hasCompare ? [{ key: 'serie', label: 'serie' }] : []),
    { key: 'data', label: 'data_utc_iso', format: formatIsoDate },
    { key: 'estacao_cod', label: 'estacao_cod' },
    { key: 'estacao_nome', label: 'estacao_nome' },
    { key: 'uf', label: 'uf' },
    { key: 'regiao', label: 'regiao' }
  ]

  const panelHeaders = [
    {
      id: 'temp',
      cols: [
        { key: 't_max', label: 't_max_c' },
        { key: 't_med', label: 't_med_c' },
        { key: 't_min', label: 't_min_c' }
      ]
    },
    { id: 'press', cols: [{ key: 'p_med', label: 'p_med_hpa' }] },
    { id: 'ur', cols: [{ key: 'ur_med', label: 'ur_med_pct' }] },
    { id: 'prec', cols: [{ key: 'prec', label: 'prec_mm' }] },
    { id: 'rad', cols: [{ key: 'rad', label: 'rad_mj_m2_substitui_nebulosidade' }] },
    { id: 'vel', cols: [{ key: 'v_vel', label: 'v_vel_m_s' }] },
    {
      id: 'dir',
      cols: [
        { key: 'v_dir', label: 'v_dir_deg' },
        { key: 'v_set', label: 'v_setor' }
      ]
    },
    {
      id: 'massa',
      cols: [
        { key: 'massa', label: 'massa_de_ar_final' },
        { key: 'descricao', label: 'descricao' }
      ]
    }
  ].filter((p) => enabledPanels[p.id] !== false)

  panelHeaders.forEach((p) => headers.push(...p.cols))
  headers.push(
    { key: 'n_h', label: 'n_horas_validas' },
    { key: 'periodo_recorte', label: 'periodo_recorte' },
    { key: 'n_dias_total', label: 'n_dias_total' },
    { key: 'n_dias_validos', label: 'n_dias_validos' },
    { key: 'fonte', label: 'fonte' },
    { key: 'nota_dia_utc', label: 'nota_dia_utc' },
    { key: 'citacao_abnt', label: 'citacao_abnt' }
  )

  const citationMain = buildAbntCitation({ station, startDate, endDate })

  const mapRows = (list, st, serieTag) => {
    const validCount = list.filter((d) => d.n_h !== null && d.n_h > 0).length
    return list.map((d) => ({
      ...d,
      serie: serieTag,
      estacao_cod: st?.cod || '',
      estacao_nome: st?.nome || '',
      uf: st?.uf || '',
      regiao: st?.regiao || '',
      massa: d.massa || 'Não Informada',
      descricao: d.descricao || '',
      periodo_recorte: periodLabel,
      n_dias_total: list.length,
      n_dias_validos: validCount,
      fonte: 'INMET (estação automática); Massas: ClimaWeb/LCGEA-UnB',
      nota_dia_utc: 'Dia UTC (00:00–23:59); radiação global substitui nebulosidade',
      citacao_abnt: citationMain
    }))
  }

  const rows = [
    ...mapRows(series, station, 'principal'),
    ...(hasCompare ? mapRows(compareSeries, compareStation || station, compareLabel || 'comparacao') : [])
  ]

  // Keep validDaysMain referenced cleanly if single series
  if (!hasCompare && rows.length > 0) {
    rows[0].n_dias_validos = validDaysMain
  }

  const csvContent = buildCsvString({ headers, rows })
  const cod = station?.cod || 'estacao'
  const filename = buildExportFilename({
    section: 'analise_ritmica',
    description: hasCompare ? `${cod}_comparacao` : cod,
    period: `${startDate}_${endDate}`,
    ext: 'csv'
  })
  downloadBlobFile(csvContent, filename, 'text/csv;charset=utf-8;')
}

function formatPeriodHeading(startDate, endDate) {
  if (!startDate || !endDate) return ''
  const sy = startDate.slice(0, 4)
  const ey = endDate.slice(0, 4)
  if (sy === ey && startDate === `${sy}-01-01` && endDate === `${sy}-12-31`) {
    return `ANO DE ${sy}`
  }
  return `PERÍODO: ${formatDateBr(startDate)} A ${formatDateBr(endDate)}`
}

function stripOuterSvg(markup) {
  return markup
    .replace(/^<\?xml[^>]*\?>\s*/i, '')
    .replace(/^<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '')
}

function buildMasterA3Svg({
  chartSvgMarkup,
  chartH,
  compareChartSvgMarkup = '',
  compareChartH = 0,
  compareTitle = '',
  station,
  startDate,
  endDate,
  totalDays,
  validDays,
  enabledPanels = {}
}) {
  // A3 landscape proportions: 420mm x 297mm -> 1754 x 1240 viewBox
  const W = 1754
  const H = 1240
  const chartW = 1660
  const hasCompare = Boolean(compareChartSvgMarkup)

  const innerMain = stripOuterSvg(chartSvgMarkup)
  const innerCompare = hasCompare ? stripOuterSvg(compareChartSvgMarkup) : ''

  const footerY = 984
  const footerH = 226
  const stationName = (station?.nome || station?.cod || 'ESTAÇÃO').toUpperCase()
  const stationCode = station?.cod || '—'
  const stationUf = station?.uf || '—'
  const stationTitle = `ESTAÇÃO AUTOMÁTICA DE ${stationName} (${stationCode} · ${stationUf})`

  const metaParts = []
  if (station?.regiao) metaParts.push(`Região: ${station.regiao}`)
  if (station?.alt !== null && station?.alt !== undefined) metaParts.push(`Alt: ${fmtInt(station.alt)} m`)
  if (station?.lat !== null && station?.lon !== null && station?.lat !== undefined && station?.lon !== undefined) {
    metaParts.push(`Coord: ${fmtNum(station.lat, 2)}°, ${fmtNum(station.lon, 2)}°`)
  }
  const stationMetaLine = metaParts.join(' · ')

  const periodText = formatPeriodHeading(startDate, endDate)
  const activeCount = PANELS_CONFIG.filter((p) => enabledPanels[p.id] !== false).length
  const filterSummary = activeCount === PANELS_CONFIG.length
    ? 'Todos os 8 painéis ativos'
    : `Painéis (${activeCount}/${PANELS_CONFIG.length}): ${PANELS_CONFIG.filter((p) => enabledPanels[p.id] !== false).map((p) => p.label.replace('*', '')).join(', ')}`

  const generatedDate = formatDateBr(new Date().toISOString().slice(0, 10))

  const massKeys = ['mEc', 'mEa', 'mTa', 'mTc', 'mPa', 'Não Informada']
  const massRowsMarkup = massKeys
    .map((key, idx) => {
      const info = GLOSSARIO[key]
      const yPos = footerY + 46 + idx * 27
      const label = `${key} — ${info.nome}`
      return `<rect x="748" y="${yPos}" width="28" height="15" fill="${info.cor}" stroke="#0F1C2E" stroke-width="0.8" />
        <text x="784" y="${yPos + 12}" font-family="${FONT_SANS}" font-size="12.5" font-weight="500" fill="#0F1C2E">${escapeXml(label)}</text>`
    })
    .join('')

  const windSectorSwatches = WIND_SECTORS.map((sec, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    const xPos = 382 + col * 66
    const yPos = footerY + 56 + row * 28
    return `<rect x="${xPos}" y="${yPos}" width="16" height="14" fill="${sec.color}" stroke="#0F1C2E" stroke-width="0.8" />
      <text x="${xPos + 22}" y="${yPos + 11.5}" font-family="${FONT_SANS}" font-size="12.5" font-weight="600" fill="#0F1C2E">${sec.code}</text>`
  }).join('')

  const chartsBlock = hasCompare
    ? `<text x="52" y="34" font-family="${FONT_SANS}" font-size="12" font-weight="700" fill="#0F1C2E">Principal: ${escapeXml(stationTitle)}</text>
       <svg x="47" y="40" width="${chartW}" height="${chartH}" viewBox="0 0 ${chartW} ${chartH}" preserveAspectRatio="xMidYMid meet">${innerMain}</svg>
       <text x="52" y="502" font-family="${FONT_SANS}" font-size="12" font-weight="700" fill="#1B5FAA">Comparação: ${escapeXml(compareTitle)}</text>
       <svg x="47" y="508" width="${chartW}" height="${compareChartH}" viewBox="0 0 ${chartW} ${compareChartH}" preserveAspectRatio="xMidYMid meet">${innerCompare}</svg>`
    : `<svg x="47" y="24" width="${chartW}" height="${chartH}" viewBox="0 0 ${chartW} ${chartH}" preserveAspectRatio="xMidYMid meet">${innerMain}</svg>`

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#FFFFFF" />
  <rect x="34" y="16" width="${W - 68}" height="${H - 32}" fill="#FFFFFF" stroke="#0F1C2E" stroke-width="1.5" />

  ${chartsBlock}

  <text x="52" y="${footerY - 10}" font-family="${FONT_SANS}" font-size="10.5" fill="#4A5A6C">
    * Estação automática INMET sem nebulosidade; radiação global (MJ/m²) substitui nebulosidade. Massa de ar = classificação da macrorregião (${escapeXml(station?.regiao || '—')}), não pontual. Dia UTC.
  </text>

  <rect x="47" y="${footerY}" width="${chartW}" height="${footerH}" fill="#F7F9FB" stroke="#0F1C2E" stroke-width="1.4" />

  <rect x="47" y="${footerY}" width="42" height="${footerH}" fill="#EDF2F7" stroke="#0F1C2E" stroke-width="1.2" />
  <text x="73" y="${footerY + footerH / 2}" text-anchor="middle" font-family="${FONT_SANS}" font-size="15" font-weight="700" letter-spacing="3" fill="#0F1C2E" transform="rotate(-90 73 ${footerY + footerH / 2})">LEGENDA</text>

  <text x="225" y="${footerY + 30}" text-anchor="middle" font-family="${FONT_SANS}" font-size="14" font-weight="700" fill="#0F1C2E">Temperatura e pressão</text>
  <text x="108" y="${footerY + 70}" font-family="${FONT_SANS}" font-size="13" fill="#0F1C2E">Temperatura máxima</text>
  <line x1="258" y1="${footerY + 65}" x2="340" y2="${footerY + 65}" stroke="#DC2626" stroke-width="3" />
  <text x="108" y="${footerY + 104}" font-family="${FONT_SANS}" font-size="13" fill="#0F1C2E">Temperatura média</text>
  <line x1="258" y1="${footerY + 99}" x2="340" y2="${footerY + 99}" stroke="#16A34A" stroke-width="3" />
  <text x="108" y="${footerY + 138}" font-family="${FONT_SANS}" font-size="13" fill="#0F1C2E">Temperatura mínima</text>
  <line x1="258" y1="${footerY + 133}" x2="340" y2="${footerY + 133}" stroke="#2563EB" stroke-width="3" />
  <text x="108" y="${footerY + 178}" font-family="${FONT_SANS}" font-size="13" font-weight="700" fill="#1B5FAA">A</text>
  <text x="122" y="${footerY + 178}" font-family="${FONT_SANS}" font-size="12.5" fill="#0F1C2E">alta ·</text>
  <text x="158" y="${footerY + 178}" font-family="${FONT_SANS}" font-size="13" font-weight="700" fill="#C0392F">B</text>
  <text x="172" y="${footerY + 178}" font-family="${FONT_SANS}" font-size="12.5" fill="#0F1C2E">baixa (pressão)</text>

  <line x1="364" y1="${footerY}" x2="364" y2="${footerY + footerH}" stroke="#DCE3EA" stroke-width="1" />

  <text x="448" y="${footerY + 32}" text-anchor="middle" font-family="${FONT_SANS}" font-size="14" font-weight="700" fill="#0F1C2E">Direções do vento</text>
  ${windSectorSwatches}
  <rect x="382" y="${footerY + 184}" width="14" height="12" fill="${WIND_CALM_COLOR}" stroke="#0F1C2E" stroke-width="0.7" />
  <text x="402" y="${footerY + 194}" font-family="${FONT_SANS}" font-size="11.5" font-weight="600" fill="#0F1C2E">C · Calmo (&lt;0,5 m/s)</text>
  ${buildCompassRoseSvgMarkup(618, footerY + 114, 56, '#0F1C2E')}

  <line x1="728" y1="${footerY}" x2="728" y2="${footerY + footerH}" stroke="#0F1C2E" stroke-width="1.2" />

  <text x="935" y="${footerY + 28}" text-anchor="middle" font-family="${FONT_SANS}" font-size="14" font-weight="700" fill="#0F1C2E">Sistemas Atmosféricos (macrorregião)</text>
  ${massRowsMarkup}

  <line x1="1150" y1="${footerY}" x2="1150" y2="${footerY + footerH}" stroke="#0F1C2E" stroke-width="1.4" />

  <text x="1428" y="${footerY + 34}" text-anchor="middle" font-family="${FONT_SANS}" font-size="20" font-weight="700" fill="#0F1C2E">GRÁFICO DE ANÁLISE RÍTMICA</text>
  <text x="1428" y="${footerY + 62}" text-anchor="middle" font-family="${FONT_SANS}" font-size="13.5" font-weight="700" fill="#1B5FAA">${escapeXml(stationTitle)}</text>
  <text x="1428" y="${footerY + 84}" text-anchor="middle" font-family="${FONT_SANS}" font-size="11.5" fill="#4A5A6C">${escapeXml(stationMetaLine)}</text>
  <text x="1428" y="${footerY + 108}" text-anchor="middle" font-family="${FONT_SANS}" font-size="13" font-weight="600" fill="#0F1C2E">${escapeXml(periodText)} · n = ${fmtInt(totalDays)} dias (${fmtInt(validDays)} válidos)</text>
  <text x="1428" y="${footerY + 130}" text-anchor="middle" font-family="${FONT_SANS}" font-size="11" fill="#4A5A6C">${escapeXml(filterSummary.slice(0, 74))}</text>
  <text x="1428" y="${footerY + 158}" text-anchor="middle" font-family="${FONT_SANS}" font-size="11.5" font-weight="600" fill="#0F1C2E">Dados: INMET · Massas: ClimaWeb / LCGEA-UnB</text>
  <text x="1428" y="${footerY + 180}" text-anchor="middle" font-family="${FONT_SANS}" font-size="10" fill="#4A5A6C">ABNT NBR 6023: INMET; LCGEA/UnB. ClimaWeb (${escapeXml(stationCode)}/${escapeXml(stationUf)}). Acesso em ${escapeXml(generatedDate)}.</text>
  <text x="1428" y="${footerY + 200}" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.5" fill="#4A5A6C">ClimaWeb · UnB / LCGEA · Gerado em ${escapeXml(generatedDate)}</text>
</svg>`
}

function renderOffscreenChartSvg(series, enabledPanels, chartW, targetH) {
  const { option } = buildRitmicaEChartOption({
    series,
    enabledPanels,
    theme: 'light',
    isMobile: false,
    includeDataZoom: false,
    targetHeight: targetH
  })
  if (!option) return { svg: '', height: 0 }

  const chartH = targetH
  const { baseOption } = buildChartTheme('light')

  const offscreen = document.createElement('div')
  offscreen.style.position = 'fixed'
  offscreen.style.left = '-99999px'
  offscreen.style.top = '0'
  offscreen.style.width = `${chartW}px`
  offscreen.style.height = `${chartH}px`
  document.body.appendChild(offscreen)

  let chart = null
  try {
    chart = echarts.init(offscreen, null, { renderer: 'svg', width: chartW, height: chartH })
    chart.setOption({
      ...baseOption,
      animation: false,
      ...option,
      backgroundColor: '#FFFFFF'
    })

    const svgDataUrl = chart.getDataURL({
      type: 'svg',
      backgroundColor: '#FFFFFF',
      excludeComponents: ['dataZoom', 'toolbox']
    })

    return { svg: decodeSvgDataUrl(svgDataUrl), height: chartH }
  } finally {
    if (chart && !chart.isDisposed()) {
      chart.dispose()
    }
    offscreen.remove()
  }
}

export async function exportRitmicaVector({
  series = [],
  enabledPanels = {},
  station,
  startDate,
  endDate,
  compareSeries = [],
  compareTitle = '',
  format = 'png'
}) {
  if (!series.length) return

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready
  }

  const chartW = 1660
  const hasCompare = Array.isArray(compareSeries) && compareSeries.length > 0
  const targetH = hasCompare ? 445 : 932

  const mainRendered = renderOffscreenChartSvg(series, enabledPanels, chartW, targetH)
  if (!mainRendered.svg) return

  const compareRendered = hasCompare
    ? renderOffscreenChartSvg(compareSeries, enabledPanels, chartW, targetH)
    : { svg: '', height: 0 }

  const validDays = series.filter((d) => d.n_h !== null && d.n_h > 0).length
  const masterSvg = buildMasterA3Svg({
    chartSvgMarkup: mainRendered.svg,
    chartH: mainRendered.height,
    compareChartSvgMarkup: compareRendered.svg,
    compareChartH: compareRendered.height,
    compareTitle,
    station,
    startDate,
    endDate,
    totalDays: series.length,
    validDays,
    enabledPanels
  })

  const cod = station?.cod || 'estacao'
  const filename = buildExportFilename({
    section: 'analise_ritmica',
    description: hasCompare ? `${cod}_comparacao` : cod,
    period: `${startDate}_${endDate}`,
    ext: format === 'svg' ? 'svg' : 'png'
  })

  if (format === 'svg') {
    downloadBlobFile(masterSvg, filename, 'image/svg+xml;charset=utf-8')
    return
  }

  // PNG at 3508 x 2480 (2x of 1754x1240, A3 landscape ~300 dpi equivalent)
  const pngW = 3508
  const pngH = 2480
  const svgBlob = new Blob([masterSvg], { type: 'image/svg+xml;charset=utf-8' })
  const svgUrl = URL.createObjectURL(svgBlob)

  try {
    await new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = pngW
        canvas.height = pngH
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, pngW, pngH)
        ctx.drawImage(img, 0, 0, pngW, pngH)
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) {
            reject(new Error('Falha ao gerar imagem PNG.'))
            return
          }
          const url = URL.createObjectURL(pngBlob)
          const link = document.createElement('a')
          link.href = url
          link.setAttribute('download', filename)
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          URL.revokeObjectURL(url)
          resolve()
        }, 'image/png')
      }
      img.onerror = () => reject(new Error('Falha ao rasterizar SVG para PNG.'))
      img.src = svgUrl
    })
  } finally {
    URL.revokeObjectURL(svgUrl)
  }
}
