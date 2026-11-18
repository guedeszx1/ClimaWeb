import { supabase } from '../supabaseClient'
import { enrichRecord } from '../domain/filters'

const CLIMA_COLUMNS =
  'data_exibicao,regiao,massa_de_ar_ia,massa_de_ar_final,status_informacao,descricao,estacao,data_verificacao'
const CHUNK_SIZE = 1000
const CACHE_PREFIX = 'climaweb_records_cache_v2'
const CACHE_TTL_MS = 5 * 60 * 1000

const memoryCache = new Map()

export function getDefault24MonthCutoff() {
  const d = new Date()
  d.setUTCMonth(d.getUTCMonth() - 24)
  return d.toISOString().slice(0, 10)
}

function getCacheKey(includeOlder) {
  return `${CACHE_PREFIX}_${includeOlder ? 'full' : '24m'}`
}

function readSessionCache(cacheKey) {
  try {
    const raw = sessionStorage.getItem(cacheKey)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.data)) return null
    if (Date.now() - parsed.ts > CACHE_TTL_MS) return null
    return { ts: parsed.ts, data: parsed.data.map(enrichRecord) }
  } catch {
    return null
  }
}

function writeSessionCache(cacheKey, data) {
  const payload = JSON.stringify({ ts: Date.now(), data })
  try {
    sessionStorage.setItem(cacheKey, payload)
  } catch {
    // QuotaExceededError or private mode: evict older ClimaWeb cache entries and retry once
    try {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i)
        if (k && (k.startsWith('climaweb') || k.startsWith(CACHE_PREFIX))) {
          sessionStorage.removeItem(k)
        }
      }
      sessionStorage.setItem(cacheKey, payload)
    } catch {
      // Still exceeds quota — keep memoryCache only
    }
  }
}

export async function fetchClimaRecords({ forceRefresh = false, includeOlder = false } = {}) {
  const cacheKey = getCacheKey(includeOlder)
  const cutoffDate = includeOlder ? null : getDefault24MonthCutoff()

  if (!forceRefresh) {
    const mem = memoryCache.get(cacheKey)
    if (mem && Date.now() - mem.ts <= CACHE_TTL_MS) {
      return mem.data
    }
    const sess = readSessionCache(cacheKey)
    if (sess) {
      memoryCache.set(cacheKey, sess)
      return sess.data
    }
  }

  let firstQuery = supabase
    .from('clima_registros')
    .select(CLIMA_COLUMNS, { count: 'exact' })
    .range(0, CHUNK_SIZE - 1)
    .order('data_exibicao', { ascending: false })
    .order('regiao', { ascending: true })

  if (cutoffDate) {
    firstQuery = firstQuery.gte('data_exibicao', cutoffDate)
  }

  const { data: firstChunk, count, error: firstErr } = await firstQuery
  if (firstErr) throw firstErr

  const firstRows = (firstChunk || []).map(enrichRecord)
  const totalCount = typeof count === 'number' ? count : firstRows.length

  if (firstRows.length < CHUNK_SIZE || totalCount <= CHUNK_SIZE) {
    memoryCache.set(cacheKey, { ts: Date.now(), data: firstRows })
    writeSessionCache(cacheKey, firstRows)
    return firstRows
  }

  const pageStarts = []
  for (let start = CHUNK_SIZE; start < totalCount; start += CHUNK_SIZE) {
    pageStarts.push(start)
  }

  const restPages = await Promise.all(
    pageStarts.map(async (start) => {
      let q = supabase
        .from('clima_registros')
        .select(CLIMA_COLUMNS)
        .range(start, start + CHUNK_SIZE - 1)
        .order('data_exibicao', { ascending: false })
        .order('regiao', { ascending: true })
      if (cutoffDate) {
        q = q.gte('data_exibicao', cutoffDate)
      }
      const { data, error } = await q
      if (error) throw error
      return (data || []).map(enrichRecord)
    })
  )

  const allRows = [firstRows, ...restPages].flat()
  memoryCache.set(cacheKey, { ts: Date.now(), data: allRows })
  writeSessionCache(cacheKey, allRows)
  return allRows
}

export async function saveUserAnalysis({ userId, title, description, filters }) {
  const { error } = await supabase
    .from('user_saved_analyses')
    .insert([{
      user_id: userId,
      title,
      description,
      filters
    }])

  if (error) throw error
}
