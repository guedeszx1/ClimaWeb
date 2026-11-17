const intFmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

const fmtCache = new Map()
function getNumFmt(decimals) {
  if (!fmtCache.has(decimals)) {
    fmtCache.set(
      decimals,
      new Intl.NumberFormat('pt-BR', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      })
    )
  }
  return fmtCache.get(decimals)
}

export function fmtInt(val) {
  if (typeof val !== 'number' || Number.isNaN(val)) return '—'
  return intFmt.format(Math.round(val))
}

export function fmtNum(val, decimals = 1) {
  if (typeof val !== 'number' || Number.isNaN(val)) return '—'
  return getNumFmt(decimals).format(val)
}

export function fmtPct(val, decimals = 1) {
  if (typeof val !== 'number' || Number.isNaN(val)) return '—'
  return `${getNumFmt(decimals).format(val)}%`
}
