import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CONSENT_STORAGE_KEY,
  CONSENT_VERSION,
  resolveConsentVersion,
  getConsent,
  needsConsent,
  setConsent,
  revokeConsent,
  onChange
} from '../src/privacy/consent.js'
import { applyProviderOptOut, clearProviderOptOut } from '../src/privacy/analytics.js'

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  }
}

test('default consent has necessarios=true, metricas=false and needsConsent=true', () => {
  const storage = createMemoryStorage()
  const c = getConsent(storage)
  assert.equal(c.necessarios, true)
  assert.equal(c.metricas, false)
  assert.equal(c.decided_at, null)
  assert.equal(needsConsent(CONSENT_VERSION, storage), true)
})

test('setConsent persists metricas choice and satisfies current version', () => {
  const storage = createMemoryStorage()
  const events = []
  const unsub = onChange((val) => events.push(val))

  const saved = setConsent({ metricas: true }, { storage, now: '2026-11-17T12:00:00Z' })
  assert.equal(saved.necessarios, true)
  assert.equal(saved.metricas, true)
  assert.equal(saved.versao, CONSENT_VERSION)
  assert.equal(needsConsent(CONSENT_VERSION, storage), false)

  const raw = JSON.parse(storage.getItem(CONSENT_STORAGE_KEY))
  assert.deepEqual(raw, {
    versao: CONSENT_VERSION,
    metricas: true,
    decided_at: '2026-11-17T12:00:00Z'
  })
  assert.equal(events.length, 1)
  unsub()
})

test('policy version change triggers needsConsent again', () => {
  const storage = createMemoryStorage()
  setConsent({ metricas: true }, { version: '2026-11-17', storage })
  assert.equal(needsConsent('2026-11-17', storage), false)
  assert.equal(needsConsent('2027-01-01', storage), true)
})

test('revokeConsent sets metricas=false while keeping necessarios=true', () => {
  const storage = createMemoryStorage()
  setConsent({ metricas: true }, { storage })
  const revoked = revokeConsent({ storage, now: '2026-11-17T13:00:00Z' })
  assert.equal(revoked.metricas, false)
  assert.equal(revoked.necessarios, true)
  assert.equal(getConsent(storage).metricas, false)
  assert.equal(needsConsent(CONSENT_VERSION, storage), false)
})

test('resolveConsentVersion derives version from privacidade/cookies frontmatter', () => {
  assert.equal(resolveConsentVersion('minuta', 'minuta'), CONSENT_VERSION)
  assert.equal(resolveConsentVersion('2026-12-01', 'minuta'), '2026-12-01')
  assert.equal(resolveConsentVersion('2026-12-01', '2026-12-05'), '2026-12-01|2026-12-05')
})

test('applyProviderOptOut sets umami.disabled and plausible_ignore and clearProviderOptOut removes them', () => {
  const storage = createMemoryStorage()
  const removeItem = (k) => storage.removeItem(k)
  const store = { ...storage, removeItem }

  applyProviderOptOut({ provider: 'umami' }, store)
  assert.equal(store.getItem('umami.disabled'), '1')
  clearProviderOptOut({ provider: 'umami' }, store)
  assert.equal(store.getItem('umami.disabled'), null)

  applyProviderOptOut({ provider: 'plausible' }, store)
  assert.equal(store.getItem('plausible_ignore'), 'true')
  clearProviderOptOut({ provider: 'plausible' }, store)
  assert.equal(store.getItem('plausible_ignore'), null)
})
