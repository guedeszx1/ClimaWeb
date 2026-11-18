import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FILTERS,
  FILTER_SCHEMA_VERSION,
  enrichRecord,
  parseFiltersFromSearchParams,
  serializeFiltersToSearchParams,
  applyExclusiveRules,
  filterRecords,
  computePeriodMinMax,
  buildSupabaseFilterClauses
} from '../src/domain/filters.js'

const SAMPLE = [
  enrichRecord({
    data_exibicao: '2024-07-15',
    regiao: 'Centro',
    estacao: 'Inverno',
    massa_de_ar_final: 'mPa',
    massa_de_ar_ia: 'mTa',
    status_informacao: 'Corrigido Humano (IA Errou)',
    descricao: 'Frente fria intensa no planalto'
  }),
  enrichRecord({
    data_exibicao: '2025-01-10',
    regiao: 'Norte',
    estacao: 'Verão',
    massa_de_ar_final: 'mEc',
    massa_de_ar_ia: 'mEc',
    status_informacao: '100% IA (Não Validado)',
    descricao: 'Convecção amazônica com chuva em 2025'
  })
]

test('URL roundtrip preserves filters and sets v=1 when active', () => {
  const state = {
    years: [2024],
    startDate: '',
    endDate: '',
    regions: ['Centro'],
    seasons: [],
    metSeasons: ['JJA'],
    recurringMonths: [7],
    masses: ['mPa'],
    auditStatuses: ['corrigido'],
    onlyDivergent: true,
    textSearch: 'planalto'
  }
  const params = serializeFiltersToSearchParams(state)
  assert.equal(params.get('v'), FILTER_SCHEMA_VERSION)
  const parsed = parseFiltersFromSearchParams(params)
  assert.deepEqual(parsed, state)

  const cleared = serializeFiltersToSearchParams({
    ...state,
    years: [],
    regions: [],
    metSeasons: [],
    recurringMonths: [],
    masses: [],
    auditStatuses: [],
    onlyDivergent: false,
    textSearch: ''
  })
  assert.equal(cleared.get('v'), null)
})

test('textSearch restricts matching to descricao only (D7)', () => {
  const byDesc = filterRecords(SAMPLE, { textSearch: 'planalto' })
  assert.equal(byDesc.length, 1)
  assert.equal(byDesc[0].regiao, 'Centro')

  // Searching "mPa" or "2024" should NOT match because they are not in descricao
  assert.equal(filterRecords(SAMPLE, { textSearch: 'mPa' }).length, 0)
  assert.equal(filterRecords(SAMPLE, { textSearch: '2024' }).length, 0)
})

test('meteorological season (DJF/JJA) and recurring month filters work across years', () => {
  assert.equal(filterRecords(SAMPLE, { metSeasons: ['JJA'] }).length, 1)
  assert.equal(filterRecords(SAMPLE, { metSeasons: ['DJF'] }).length, 1)
  assert.equal(filterRecords(SAMPLE, { recurringMonths: [7] }).length, 1)
  assert.equal(filterRecords(SAMPLE, { recurringMonths: [1] }).length, 1)
})

test('applyExclusiveRules clears conflicting filter and emits notice (D4)', () => {
  const { nextState, clearedNotice } = applyExclusiveRules(
    { years: [2024], startDate: '', endDate: '' },
    'startDate',
    '2024-01-01'
  )
  assert.deepEqual(nextState.years, [])
  assert.equal(nextState.startDate, '2024-01-01')
  assert.ok(clearedNotice.includes('Anos'))
})

test('computePeriodMinMax computes min/max in O(n) and buildSupabaseFilterClauses reads schema', () => {
  const res = computePeriodMinMax(SAMPLE)
  assert.equal(res.min, '2024-07-15')
  assert.equal(res.max, '2025-01-10')
  assert.equal(res.summary, '2024-07-15 a 2025-01-10')

  const clauses = buildSupabaseFilterClauses({
    startDate: '2024-01-01',
    regions: ['Centro'],
    textSearch: 'frente'
  })
  assert.equal(clauses.length, 3)
  assert.ok(FILTERS.length >= 11)
})
