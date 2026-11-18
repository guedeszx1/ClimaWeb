import { GLOSSARIO, normalizeMass } from '../constants/glossario.js'
import { getAuditBucket } from '../constants/climaStatus.js'
import { getDomainLabel, getDomainShortLabel } from './climaticDomains.js'

export const FILTER_SCHEMA_VERSION = '1'

export const MET_SEASONS = [
  { key: 'DJF', label: 'DJF (Verão met.)', months: [12, 1, 2] },
  { key: 'MAM', label: 'MAM (Outono met.)', months: [3, 4, 5] },
  { key: 'JJA', label: 'JJA (Inverno met.)', months: [6, 7, 8] },
  { key: 'SON', label: 'SON (Primavera met.)', months: [9, 10, 11] }
]

export const MONTH_OPTIONS = [
  { value: 1, label: 'Jan' },
  { value: 2, label: 'Fev' },
  { value: 3, label: 'Mar' },
  { value: 4, label: 'Abr' },
  { value: 5, label: 'Mai' },
  { value: 6, label: 'Jun' },
  { value: 7, label: 'Jul' },
  { value: 8, label: 'Ago' },
  { value: 9, label: 'Set' },
  { value: 10, label: 'Out' },
  { value: 11, label: 'Nov' },
  { value: 12, label: 'Dez' }
]

export function getMetSeasonFromMonth(month) {
  if (month === 12 || month === 1 || month === 2) return 'DJF'
  if (month >= 3 && month <= 5) return 'MAM'
  if (month >= 6 && month <= 8) return 'JJA'
  if (month >= 9 && month <= 11) return 'SON'
  return ''
}

/**
 * Precomputes derived filter fields once at load to avoid per-keystroke Date/toLowerCase work.
 */
export function enrichRecord(item) {
  if (!item || item._enriched) return item
  const dateStr = item.data_exibicao || ''
  const year = dateStr.length >= 4 ? Number(dateStr.slice(0, 4)) : NaN
  const month = dateStr.length >= 7 ? Number(dateStr.slice(5, 7)) : NaN
  const normFinal = normalizeMass(item.massa_de_ar_final)
  const normIa = normalizeMass(item.massa_de_ar_ia)
  return {
    ...item,
    _year: Number.isFinite(year) ? year : null,
    _month: Number.isFinite(month) ? month : null,
    _metSeason: Number.isFinite(month) ? getMetSeasonFromMonth(month) : '',
    _normFinal: normFinal,
    _normIa: normIa,
    _auditBucket: getAuditBucket(item.status_informacao),
    _searchText: String(item.descricao || '').toLowerCase(),
    _enriched: true
  }
}

export const FILTERS = [
  {
    key: 'years',
    param: 'anos',
    type: 'multi-int',
    label: 'Anos',
    source: 'data_exibicao.year',
    options: 'years',
    exclusive: ['startDate', 'endDate'],
    predicate: (r, val) => val.length === 0 || val.includes(r._year),
    sql: (val) =>
      Array.isArray(val) && val.length > 0
        ? { type: 'or_year_ranges', years: val }
        : null
  },
  {
    key: 'startDate',
    param: 'inicio',
    type: 'date',
    label: 'De',
    source: 'data_exibicao',
    exclusive: ['years'],
    predicate: (r, val) => !val || (r.data_exibicao && r.data_exibicao >= val),
    sql: (val) => (val ? ['gte', 'data_exibicao', val] : null)
  },
  {
    key: 'endDate',
    param: 'fim',
    type: 'date',
    label: 'Até',
    source: 'data_exibicao',
    exclusive: ['years'],
    predicate: (r, val) => !val || (r.data_exibicao && r.data_exibicao <= val),
    sql: (val) => (val ? ['lte', 'data_exibicao', val] : null)
  },
  {
    key: 'regions',
    param: 'regioes',
    type: 'multi',
    label: 'Domínio climático',
    source: 'regiao',
    options: 'domains',
    formatLabel: getDomainLabel,
    formatShortLabel: getDomainShortLabel,
    predicate: (r, val) => val.length === 0 || val.includes(r.regiao),
    sql: (val) => (Array.isArray(val) && val.length > 0 ? ['in', 'regiao', val] : null)
  },
  {
    key: 'seasons',
    param: 'estacoes',
    type: 'multi',
    label: 'Estação astronômica',
    source: 'estacao',
    options: 'seasons',
    predicate: (r, val) => val.length === 0 || val.includes(r.estacao),
    sql: (val) => (Array.isArray(val) && val.length > 0 ? ['in', 'estacao', val] : null)
  },
  {
    key: 'metSeasons',
    param: 'estmet',
    type: 'multi',
    label: 'Estação meteorológica',
    source: 'data_exibicao.month',
    options: MET_SEASONS.map((s) => s.key),
    predicate: (r, val) => val.length === 0 || val.includes(r._metSeason),
    sql: null
  },
  {
    key: 'recurringMonths',
    param: 'meses',
    type: 'multi-int',
    label: 'Meses recorrentes',
    source: 'data_exibicao.month',
    options: MONTH_OPTIONS.map((m) => m.value),
    predicate: (r, val) => val.length === 0 || val.includes(r._month),
    sql: null
  },
  {
    key: 'masses',
    param: 'massas',
    type: 'multi',
    label: 'Massa final',
    source: 'massa_de_ar_final',
    options: Object.keys(GLOSSARIO),
    predicate: (r, val) => val.length === 0 || val.includes(r._normFinal),
    sql: (val) => (Array.isArray(val) && val.length > 0 ? ['in', 'massa_de_ar_final', val] : null)
  },
  {
    key: 'auditStatuses',
    param: 'status',
    type: 'multi',
    label: 'Auditoria',
    source: 'audit_bucket',
    options: ['ia', 'validado', 'corrigido'],
    predicate: (r, val) => val.length === 0 || val.includes(r._auditBucket),
    sql: null
  },
  {
    key: 'onlyDivergent',
    param: 'divergiu',
    type: 'flag',
    label: 'IA divergiu',
    source: 'massa_de_ar_ia!=massa_de_ar_final',
    predicate: (r, val) => !val || r._normIa !== r._normFinal,
    sql: null
  },
  {
    key: 'textSearch',
    param: 'q',
    type: 'text',
    label: 'Busca na descrição',
    source: 'descricao',
    debounceMs: 250,
    predicate: (r, val) => !val || r._searchText.includes(val),
    sql: (val) => (val ? ['ilike', 'descricao', `%${val}%`] : null)
  }
]

const parseCsvParam = (val) => (val ? val.split(',').map((s) => s.trim()).filter(Boolean) : [])

export function parseFiltersFromSearchParams(searchParams) {
  const state = {}
  for (const f of FILTERS) {
    const raw = searchParams.get(f.param)
    if (f.type === 'multi-int') {
      state[f.key] = parseCsvParam(raw).map(Number).filter((n) => !Number.isNaN(n))
    } else if (f.type === 'multi') {
      state[f.key] = parseCsvParam(raw)
    } else if (f.type === 'flag') {
      state[f.key] = raw === '1'
    } else {
      state[f.key] = raw || ''
    }
  }
  return state
}

export function serializeFiltersToSearchParams(state, baseParams = new URLSearchParams()) {
  const next = new URLSearchParams(baseParams)
  let hasAny = false

  for (const f of FILTERS) {
    const val = state[f.key]
    if (f.type === 'multi-int' || f.type === 'multi') {
      if (Array.isArray(val) && val.length > 0) {
        next.set(f.param, val.join(','))
        hasAny = true
      } else {
        next.delete(f.param)
      }
    } else if (f.type === 'flag') {
      if (val) {
        next.set(f.param, '1')
        hasAny = true
      } else {
        next.delete(f.param)
      }
    } else {
      if (val) {
        next.set(f.param, val)
        hasAny = true
      } else {
        next.delete(f.param)
      }
    }
  }

  if (hasAny) {
    next.set('v', FILTER_SCHEMA_VERSION)
  } else {
    next.delete('v')
  }
  return next
}

export function applyExclusiveRules(prevState, changedKey, newValue) {
  const def = FILTERS.find((f) => f.key === changedKey)
  const nextState = { ...prevState, [changedKey]: newValue }
  let clearedNotice = ''

  if (!def?.exclusive?.length) return { nextState, clearedNotice }

  const isSettingNonEmpty = Array.isArray(newValue) ? newValue.length > 0 : Boolean(newValue)
  if (!isSettingNonEmpty) return { nextState, clearedNotice }

  const clearedLabels = []
  for (const exKey of def.exclusive) {
    const exDef = FILTERS.find((f) => f.key === exKey)
    if (!exDef) continue
    const prevExVal = nextState[exKey]
    const wasActive = Array.isArray(prevExVal) ? prevExVal.length > 0 : Boolean(prevExVal)
    if (wasActive) {
      nextState[exKey] = exDef.type.startsWith('multi') ? [] : exDef.type === 'flag' ? false : ''
      clearedLabels.push(exDef.label)
    }
  }

  if (clearedLabels.length > 0) {
    clearedNotice = `Filtro "${def.label}" substituiu ${clearedLabels.join(' e ')} (seleções mutuamente exclusivas).`
  }

  return { nextState, clearedNotice }
}

export function filterRecords(records = [], state = {}) {
  if (state.startDate && state.endDate && state.startDate > state.endDate) {
    return []
  }
  const normalizedState = {
    ...state,
    textSearch: String(state.textSearch || '').trim().toLowerCase()
  }

  const activeFilters = FILTERS.filter((f) => {
    const val = normalizedState[f.key]
    if (f.type === 'multi' || f.type === 'multi-int') return Array.isArray(val) && val.length > 0
    if (f.type === 'flag') return Boolean(val)
    return Boolean(val)
  })

  if (activeFilters.length === 0) return records

  return records.filter((raw) => {
    const r = raw._enriched ? raw : enrichRecord(raw)
    for (let i = 0; i < activeFilters.length; i++) {
      const f = activeFilters[i]
      if (!f.predicate(r, normalizedState[f.key])) return false
    }
    return true
  })
}

export function computePeriodMinMax(records = []) {
  if (!records.length) return { min: '', max: '', summary: 'sem registros' }
  let min = ''
  let max = ''
  for (let i = 0; i < records.length; i++) {
    const d = records[i]?.data_exibicao
    if (!d) continue
    if (!min || d < min) min = d
    if (!max || d > max) max = d
  }
  if (!min) return { min: '', max: '', summary: 'sem datas' }
  return { min, max, summary: `${min} a ${max}` }
}

export function buildSupabaseFilterClauses(state = {}) {
  const clauses = []
  for (const f of FILTERS) {
    if (!f.sql) continue
    const val = state[f.key]
    const clause = f.sql(val)
    if (clause) clauses.push(clause)
  }
  return clauses
}
