export const CONSENT_STORAGE_KEY = 'climaweb_consent'
export const CONSENT_VERSION = '2026-11-17'

export function resolveConsentVersion(privVersao, cookiesVersao) {
  const p = privVersao && privVersao !== 'minuta' ? String(privVersao).trim() : ''
  const c = cookiesVersao && cookiesVersao !== 'minuta' ? String(cookiesVersao).trim() : ''
  if (p && c) return `${p}|${c}`
  if (p) return p
  if (c) return c
  return CONSENT_VERSION
}

const listeners = new Set()

function getDefaultStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage
    }
  } catch {
    // ignore storage access errors
  }
  return null
}

function defaultState() {
  return {
    versao: null,
    necessarios: true,
    metricas: false,
    decided_at: null
  }
}

export function getConsent(storage = getDefaultStorage()) {
  if (!storage) return defaultState()
  try {
    const raw = storage.getItem(CONSENT_STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw)
    return {
      versao: typeof parsed?.versao === 'string' ? parsed.versao : null,
      necessarios: true,
      metricas: Boolean(parsed?.metricas),
      decided_at: typeof parsed?.decided_at === 'string' ? parsed.decided_at : null
    }
  } catch {
    return defaultState()
  }
}

export function needsConsent(currentVersion = CONSENT_VERSION, storage = getDefaultStorage()) {
  const current = getConsent(storage)
  if (!current.decided_at || !current.versao) return true
  return current.versao !== currentVersion
}

export function setConsent(
  { metricas = false } = {},
  { version = CONSENT_VERSION, storage = getDefaultStorage(), now = new Date().toISOString() } = {}
) {
  const next = {
    versao: version,
    metricas: Boolean(metricas),
    decided_at: now
  }
  if (storage) {
    try {
      storage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({
        versao: next.versao,
        metricas: next.metricas,
        decided_at: next.decided_at
      }))
    } catch {
      // ignore storage quota errors
    }
  }
  const full = { ...next, necessarios: true }
  listeners.forEach((fn) => {
    try {
      fn(full)
    } catch {
      // ignore listener errors
    }
  })
  return full
}

export function revokeConsent(options = {}) {
  return setConsent({ metricas: false }, options)
}

export function onChange(listener) {
  if (typeof listener !== 'function') return () => {}
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
