import { supabase } from '../supabaseClient'

const CLIMA_COLUMNS =
  'data_exibicao,regiao,massa_de_ar_ia,massa_de_ar_final,status_informacao,descricao,estacao,data_verificacao'
const CHUNK_SIZE = 1000
const CACHE_KEY = 'climaweb-registros-cache-v1'
const CACHE_TTL_MS = 5 * 60 * 1000

let memoryCache = null

function readSessionCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.data)) return null
    if (Date.now() - parsed.ts > CACHE_TTL_MS) return null
    return parsed
  } catch {
    return null
  }
}

function writeSessionCache(data) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }))
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchClimaRecords({ forceRefresh = false } = {}) {
  if (!forceRefresh) {
    if (memoryCache && Date.now() - memoryCache.ts <= CACHE_TTL_MS) {
      return memoryCache.data
    }
    const sess = readSessionCache()
    if (sess) {
      memoryCache = sess
      return sess.data
    }
  }

  const { data: firstChunk, count, error: firstErr } = await supabase
    .from('clima_registros')
    .select(CLIMA_COLUMNS, { count: 'exact' })
    .range(0, CHUNK_SIZE - 1)
    .order('data_exibicao', { ascending: false })
    .order('regiao', { ascending: true })

  if (firstErr) throw firstErr

  const firstRows = firstChunk || []
  const totalCount = typeof count === 'number' ? count : firstRows.length

  if (firstRows.length < CHUNK_SIZE || totalCount <= CHUNK_SIZE) {
    memoryCache = { ts: Date.now(), data: firstRows }
    writeSessionCache(firstRows)
    return firstRows
  }

  const pageStarts = []
  for (let start = CHUNK_SIZE; start < totalCount; start += CHUNK_SIZE) {
    pageStarts.push(start)
  }

  const restPages = await Promise.all(
    pageStarts.map(async (start) => {
      const { data, error } = await supabase
        .from('clima_registros')
        .select(CLIMA_COLUMNS)
        .range(start, start + CHUNK_SIZE - 1)
        .order('data_exibicao', { ascending: false })
        .order('regiao', { ascending: true })
      if (error) throw error
      return data || []
    })
  )

  const allRows = [firstRows, ...restPages].flat()
  memoryCache = { ts: Date.now(), data: allRows }
  writeSessionCache(allRows)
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
