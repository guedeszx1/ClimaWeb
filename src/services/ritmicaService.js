import { asset } from '../utils/asset'
const ESTACOES_INDEX_URL = asset('inmet/estacoes.json')
const ESTACAO_BASE_URL = asset('inmet/estacoes')

let cachedIndex = null
let inflightIndex = null
const stationCache = new Map()
const inflightStations = new Map()

function assertJsonResponse(res, label) {
  if (!res.ok) {
    const err = new Error(
      res.status === 404
        ? `${label} ainda não disponível no servidor (404).`
        : `Falha ao carregar ${label} (HTTP ${res.status}).`
    )
    err.status = res.status
    throw err
  }
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('text/html')) {
    const err = new Error(`${label} ainda não disponível no servidor (resposta HTML).`)
    err.status = 404
    throw err
  }
}

export async function fetchEstacoesIndex() {
  if (cachedIndex) return cachedIndex
  if (inflightIndex) return inflightIndex

  inflightIndex = fetch(ESTACOES_INDEX_URL, { headers: { Accept: 'application/json' } })
    .then(async (res) => {
      assertJsonResponse(res, 'Índice de estações (/inmet/estacoes.json)')
      const json = await res.json()
      if (!Array.isArray(json)) {
        throw new Error('Formato inválido em /inmet/estacoes.json (esperado array).')
      }
      const normalized = json
        .filter((s) => s && s.cod)
        .map((s) => ({
          cod: String(s.cod),
          nome: String(s.nome || s.cod),
          uf: String(s.uf || ''),
          lat: typeof s.lat === 'number' ? s.lat : null,
          lon: typeof s.lon === 'number' ? s.lon : null,
          alt: typeof s.alt === 'number' ? s.alt : null,
          regiao: String(s.regiao || ''),
          anos: Array.isArray(s.anos) ? s.anos.map(Number).filter((n) => !Number.isNaN(n)).sort((a, b) => b - a) : [],
          ini: s.ini || null,
          fim: s.fim || null
        }))
      cachedIndex = normalized
      return normalized
    })
    .finally(() => {
      inflightIndex = null
    })

  return inflightIndex
}

function mapStationJson(json, cod) {
  if (!json || !Array.isArray(json.cols) || !Array.isArray(json.rows)) {
    throw new Error(`Formato inválido em /inmet/estacoes/${cod}.json (esperado cols e rows).`)
  }

  const idx = {}
  json.cols.forEach((col, i) => {
    idx[col] = i
  })

  const yearCounts = new Map()
  const records = json.rows.map((row) => {
    const data = row[idx.data] ?? null
    const n_h = row[idx.n_h] ?? null
    if (data && typeof n_h === 'number' && n_h > 0) {
      const y = Number(String(data).slice(0, 4))
      if (!Number.isNaN(y)) {
        yearCounts.set(y, (yearCounts.get(y) || 0) + 1)
      }
    } else if (data && row[idx.t_med] !== null && row[idx.t_med] !== undefined) {
      const y = Number(String(data).slice(0, 4))
      if (!Number.isNaN(y)) {
        yearCounts.set(y, (yearCounts.get(y) || 0) + 1)
      }
    }
    return {
      data,
      t_max: row[idx.t_max] ?? null,
      t_med: row[idx.t_med] ?? null,
      t_min: row[idx.t_min] ?? null,
      p_med: row[idx.p_med] ?? null,
      ur_med: row[idx.ur_med] ?? null,
      prec: row[idx.prec] ?? null,
      rad: row[idx.rad] ?? null,
      v_vel: row[idx.v_vel] ?? null,
      v_dir: row[idx.v_dir] ?? null,
      v_set: row[idx.v_set] ?? null,
      n_h
    }
  })

  const derivedYears = [...yearCounts.entries()]
    .filter(([, count]) => count >= 300)
    .map(([y]) => y)
    .sort((a, b) => b - a)

  const fallbackYears = [...yearCounts.keys()].sort((a, b) => b - a)

  return {
    cod: json.cod || cod,
    nome: json.nome || cod,
    uf: json.uf || '',
    lat: typeof json.lat === 'number' ? json.lat : null,
    lon: typeof json.lon === 'number' ? json.lon : null,
    alt: typeof json.alt === 'number' ? json.alt : null,
    regiao: json.regiao || '',
    derivedYears: derivedYears.length > 0 ? derivedYears : fallbackYears,
    records
  }
}

export async function fetchEstacaoDiario(cod) {
  if (!cod) throw new Error('Código da estação não informado.')
  if (stationCache.has(cod)) return stationCache.get(cod)
  if (inflightStations.has(cod)) return inflightStations.get(cod)

  const url = `${ESTACAO_BASE_URL}/${encodeURIComponent(cod)}.json`
  const promise = fetch(url, { headers: { Accept: 'application/json' } })
    .then(async (res) => {
      assertJsonResponse(res, `Dados da estação ${cod} (${url})`)
      const json = await res.json()
      const parsed = mapStationJson(json, cod)
      stationCache.set(cod, parsed)
      return parsed
    })
    .finally(() => {
      inflightStations.delete(cod)
    })

  inflightStations.set(cod, promise)
  return promise
}

export function resetRitmicaCache(cod = null) {
  if (cod) {
    stationCache.delete(cod)
    inflightStations.delete(cod)
    return
  }
  cachedIndex = null
  inflightIndex = null
  stationCache.clear()
  inflightStations.clear()
}

export function enumerateUtcDays(startDate, endDate) {
  if (!startDate || !endDate || startDate > endDate) return []
  const days = []
  const cur = new Date(`${startDate}T00:00:00Z`)
  const end = new Date(`${endDate}T00:00:00Z`)
  if (Number.isNaN(cur.getTime()) || Number.isNaN(end.getTime())) return []

  let safety = 0
  while (cur <= end && safety < 400) {
    days.push(cur.toISOString().slice(0, 10))
    cur.setUTCDate(cur.getUTCDate() + 1)
    safety++
  }
  return days
}

export function buildDailySeries({ stationRecords = [], climaRecords = [], regiao = '', startDate, endDate }) {
  const days = enumerateUtcDays(startDate, endDate)
  if (days.length === 0) return []

  const stationByDate = new Map()
  stationRecords.forEach((rec) => {
    if (rec?.data) stationByDate.set(rec.data, rec)
  })

  const climaByDate = new Map()
  if (regiao && Array.isArray(climaRecords)) {
    climaRecords.forEach((rec) => {
      if (rec?.regiao === regiao && rec?.data_exibicao) {
        climaByDate.set(rec.data_exibicao, rec)
      }
    })
  }

  return days.map((dateStr) => {
    const obs = stationByDate.get(dateStr) || null
    const sys = climaByDate.get(dateStr) || null
    return {
      data: dateStr,
      t_max: obs?.t_max ?? null,
      t_med: obs?.t_med ?? null,
      t_min: obs?.t_min ?? null,
      p_med: obs?.p_med ?? null,
      ur_med: obs?.ur_med ?? null,
      prec: obs?.prec ?? null,
      rad: obs?.rad ?? null,
      v_vel: obs?.v_vel ?? null,
      v_dir: obs?.v_dir ?? null,
      v_set: obs?.v_set ?? null,
      n_h: obs?.n_h ?? null,
      massa: sys?.massa_de_ar_final || null,
      descricao: sys?.descricao || '',
      status: sys?.status_informacao || ''
    }
  })
}
