import { asset } from '../utils/asset'
const INMET_URL = asset('inmet/regiao_diario.json')

let cachedData = null
let inflightPromise = null

function mapRows(json) {
  if (!json || !Array.isArray(json.cols) || !Array.isArray(json.rows)) {
    throw new Error('Formato inválido em /inmet/regiao_diario.json (esperado meta, cols e rows).')
  }

  const idx = {}
  json.cols.forEach((col, i) => {
    idx[col] = i
  })

  const records = json.rows.map((row) => ({
    data: row[idx.data] ?? null,
    regiao: row[idx.regiao] ?? null,
    n: row[idx.n] ?? null,
    t_med: row[idx.t_med] ?? null,
    t_min: row[idx.t_min] ?? null,
    t_max: row[idx.t_max] ?? null,
    ur_med: row[idx.ur_med] ?? null,
    p_med: row[idx.p_med] ?? null,
    prec: row[idx.prec] ?? null,
    v_vel: row[idx.v_vel] ?? null,
    v_dir: row[idx.v_dir] ?? null,
    rosa: Array.isArray(row[idx.rosa]) ? row[idx.rosa] : null
  }))

  return {
    meta: json.meta || {},
    records
  }
}

export async function fetchInmetRegiaoDiario() {
  if (cachedData) return cachedData
  if (inflightPromise) return inflightPromise

  inflightPromise = fetch(INMET_URL, { headers: { Accept: 'application/json' } })
    .then(async (res) => {
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('Arquivo /inmet/regiao_diario.json ainda não disponível no servidor (404).')
        }
        throw new Error(`Falha ao carregar dados INMET (HTTP ${res.status}).`)
      }
      const contentType = res.headers.get('content-type') || ''
      if (contentType.includes('text/html')) {
        throw new Error('Arquivo /inmet/regiao_diario.json ainda não disponível (resposta HTML).')
      }
      const json = await res.json()
      const parsed = mapRows(json)
      cachedData = parsed
      return parsed
    })
    .finally(() => {
      inflightPromise = null
    })

  return inflightPromise
}

export function resetInmetCache() {
  cachedData = null
  inflightPromise = null
}
