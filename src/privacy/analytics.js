import { getConsent } from './consent.js'

const SCRIPT_ATTR = 'data-climaweb-analytics'

export function getAnalyticsConfig(env = import.meta.env || {}) {
  const provider = String(env.VITE_ANALYTICS_PROVIDER || '').trim().toLowerCase()
  if (provider === 'umami') {
    const src = String(env.VITE_UMAMI_SRC || '').trim()
    const websiteId = String(env.VITE_UMAMI_WEBSITE_ID || '').trim()
    if (src && websiteId) return { provider: 'umami', src, websiteId }
  } else if (provider === 'plausible') {
    const domain = String(env.VITE_PLAUSIBLE_DOMAIN || '').trim()
    const src = String(env.VITE_PLAUSIBLE_SRC || '').trim()
    if (domain && src) return { provider: 'plausible', domain, src }
  } else if (provider === 'ga4') {
    const ga4Id = String(env.VITE_GA4_ID || '').trim()
    if (ga4Id) return { provider: 'ga4', ga4Id }
  }
  return null
}

export function isAnalyticsConfigured(env = import.meta.env || {}) {
  return Boolean(getAnalyticsConfig(env))
}

function removeInjectedScripts() {
  if (typeof document === 'undefined') return
  document.querySelectorAll(`script[${SCRIPT_ATTR}]`).forEach((el) => el.remove())
}

function expireCookie(name) {
  if (typeof document === 'undefined') return
  const hostParts = window.location.hostname.split('.')
  const domains = ['', window.location.hostname]
  if (hostParts.length >= 2) {
    domains.push(`.${hostParts.slice(-2).join('.')}`)
  }
  domains.forEach((domain) => {
    const domainPart = domain ? `; domain=${domain}` : ''
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainPart}`
  })
}

function clearProviderCookies(config) {
  if (typeof document === 'undefined') return
  const raw = document.cookie || ''
  const names = raw
    .split(';')
    .map((c) => c.trim().split('=')[0])
    .filter(Boolean)

  names.forEach((name) => {
    if (config?.provider === 'ga4' || name.startsWith('_ga') || name === '_gid' || name.startsWith('_gat')) {
      expireCookie(name)
    }
  })
}

function ensureGa4Bootstrap(ga4Id) {
  if (typeof window === 'undefined') return
  window.dataLayer = window.dataLayer || []
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments)
    }
  }
  window[`ga-disable-${ga4Id}`] = false
  window.gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  })
}

export function applyProviderOptOut(config, storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!config) return
  if (config.provider === 'umami') {
    try {
      storage?.setItem('umami.disabled', '1')
    } catch {
      // ignore storage errors
    }
  } else if (config.provider === 'plausible') {
    try {
      storage?.setItem('plausible_ignore', 'true')
    } catch {
      // ignore storage errors
    }
  } else if (config.provider === 'ga4' && typeof window !== 'undefined') {
    window[`ga-disable-${config.ga4Id}`] = true
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { analytics_storage: 'denied' })
    }
    clearProviderCookies(config)
  }
}

export function clearProviderOptOut(config, storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!config) return
  if (config.provider === 'umami') {
    try {
      storage?.removeItem('umami.disabled')
    } catch {
      // ignore storage errors
    }
  } else if (config.provider === 'plausible') {
    try {
      storage?.removeItem('plausible_ignore')
    } catch {
      // ignore storage errors
    }
  } else if (config.provider === 'ga4' && typeof window !== 'undefined') {
    window[`ga-disable-${config.ga4Id}`] = false
  }
}

export function syncAnalyticsWithConsent(env = import.meta.env || {}, { reloadOnRevoke = false } = {}) {
  if (typeof document === 'undefined') return false
  const config = getAnalyticsConfig(env)
  const consent = getConsent()

  if (!config || !consent.metricas) {
    const hadLoadedScript = Boolean(document.querySelector(`script[${SCRIPT_ATTR}]`))
    if (config) {
      applyProviderOptOut(config)
    }
    removeInjectedScripts()
    if (reloadOnRevoke && hadLoadedScript && typeof window !== 'undefined') {
      window.location.reload()
    }
    return false
  }

  clearProviderOptOut(config)
  const existing = document.querySelector(`script[${SCRIPT_ATTR}="${config.provider}"]`)
  if (existing) return true

  removeInjectedScripts()
  const script = document.createElement('script')
  script.async = true
  script.defer = true
  script.setAttribute(SCRIPT_ATTR, config.provider)

  if (config.provider === 'umami') {
    script.src = config.src
    script.setAttribute('data-website-id', config.websiteId)
  } else if (config.provider === 'plausible') {
    script.src = config.src
    script.setAttribute('data-domain', config.domain)
  } else if (config.provider === 'ga4') {
    ensureGa4Bootstrap(config.ga4Id)
    window.gtag('js', new Date())
    window.gtag('consent', 'update', { analytics_storage: 'granted' })
    window.gtag('config', config.ga4Id, { anonymize_ip: true, send_page_view: false })
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.ga4Id)}`
  }

  document.head.appendChild(script)
  return true
}

export function trackPageview(path, env = import.meta.env || {}) {
  if (typeof window === 'undefined') return
  const config = getAnalyticsConfig(env)
  const consent = getConsent()
  if (!config || !consent.metricas) return

  if (config.provider === 'umami' && typeof window.umami?.track === 'function') {
    window.umami.track((props) => ({ ...props, url: path }))
  } else if (config.provider === 'plausible' && typeof window.plausible === 'function') {
    window.plausible('pageview', { u: `${window.location.origin}${path}` })
  } else if (config.provider === 'ga4' && typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', { page_path: path })
  }
}
