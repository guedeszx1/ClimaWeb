import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CSV_BOM,
  escapeCsvCell,
  formatIsoDate,
  buildCsvString,
  buildExportFilename,
  formatActiveFiltersSummary,
  buildClimaRecordsCsv
} from '../src/utils/csvExport.js'

test('escapeCsvCell handles null, numbers, booleans, and RFC 4180 quoting', () => {
  assert.equal(escapeCsvCell(null), '')
  assert.equal(escapeCsvCell(undefined), '')
  assert.equal(escapeCsvCell(24.5), '24.5')
  assert.equal(escapeCsvCell(NaN), '')
  assert.equal(escapeCsvCell(true), 'true')
  assert.equal(escapeCsvCell('Centro'), 'Centro')
  assert.equal(escapeCsvCell('a, b'), '"a, b"')
  assert.equal(escapeCsvCell('disse "olá"'), '"disse ""olá"""')
  assert.equal(escapeCsvCell('linha1\nlinha2'), '"linha1\nlinha2"')
})

test('formatIsoDate normalizes ISO timestamps and DD/MM/YYYY to YYYY-MM-DD', () => {
  assert.equal(formatIsoDate('2023-07-12'), '2023-07-12')
  assert.equal(formatIsoDate('2023-07-12T15:30:00Z'), '2023-07-12')
  assert.equal(formatIsoDate('12/07/2023'), '2023-07-12')
  assert.equal(formatIsoDate(''), '')
})

test('buildCsvString prepends UTF-8 BOM, keeps comment-free header, and never mutates rows', () => {
  const rows = [
    { data: '2023-07-12', temp: 22.35, obs: 'Normal, sem chuva' }
  ]
  const snapshot = structuredClone(rows)
  const csv = buildCsvString({
    headers: [
      { key: 'data', label: 'data_iso', format: formatIsoDate },
      { key: 'temp', label: 'temperatura_media_C' },
      { key: 'obs', label: 'observacao' }
    ],
    rows
  })

  assert.ok(csv.startsWith(CSV_BOM))
  const lines = csv.slice(1).split('\n')
  assert.equal(lines[0], 'data_iso,temperatura_media_C,observacao')
  assert.equal(lines[1], '2023-07-12,22.35,"Normal, sem chuva"')
  assert.deepEqual(rows, snapshot)
})

test('buildClimaRecordsCsv respects useFinalClassification without mutating records', () => {
  const records = [
    {
      data_exibicao: '2024-01-15',
      regiao: 'Centro',
      massa_de_ar_final: 'mEc',
      massa_de_ar_ia: 'mTa',
      status_informacao: 'Corrigido por humano',
      descricao: 'Frente, chuva',
      estacao: 'Verão',
      data_verificacao: '2024-02-01T10:00:00Z'
    }
  ]
  const csvFinal = buildClimaRecordsCsv(records, { useFinalClassification: true })
  const linesFinal = csvFinal.slice(1).split('\n')
  assert.equal(
    linesFinal[0],
    'data_iso,regiao,massa_de_ar_final,massa_de_ar_ia,status_informacao,descricao,estacao,data_verificacao_iso,macrotipo'
  )
  assert.equal(
    linesFinal[1],
    '2024-01-15,Centro,mEc,mTa,Corrigido por humano,"Frente, chuva",Verão,2024-02-01,4 Clima tropical do Brasil Central (úmido-seco)'
  )

  const csvIa = buildClimaRecordsCsv(records, { useFinalClassification: false })
  const linesIa = csvIa.slice(1).split('\n')
  assert.equal(linesIa[0], 'data_iso,regiao,massa_de_ar_ia,status_informacao,descricao,estacao,macrotipo')
  assert.equal(
    linesIa[1],
    '2024-01-15,Centro,mTa,Corrigido por humano,"Frente, chuva",Verão,4 Clima tropical do Brasil Central (úmido-seco)'
  )
})

test('buildExportFilename formats climaweb_<secao>_<descricao>_<periodo>.<ext>', () => {
  assert.equal(
    buildExportFilename({
      section: 'Visão Geral',
      description: 'Mapa Regional',
      period: '2023-01-01_a_2023-12-31',
      ext: 'png'
    }),
    'climaweb_visao_geral_mapa_regional_2023_01_01_a_2023_12_31.png'
  )
  assert.equal(
    buildExportFilename({ section: 'Auditoria', description: 'Matriz Confusão', ext: 'csv' }),
    'climaweb_auditoria_matriz_confusao_todo_periodo.csv'
  )
})

test('formatActiveFiltersSummary summarizes active filters and defaults cleanly', () => {
  assert.equal(formatActiveFiltersSummary({}), 'Sem filtros restritivos (recorte completo)')
  assert.equal(
    formatActiveFiltersSummary({
      selectedRegions: ['Centro', 'Sul'],
      selectedMasses: ['mPa'],
      onlyDivergent: true
    }),
    'Domínios: Centro (4 Trop. Brasil Central), Sul (5 Subtropical úmido) · Massas: mPa · Somente divergentes'
  )
})
