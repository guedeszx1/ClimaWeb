import { useCallback, useEffect, useState, useMemo, useRef, lazy, Suspense } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Sun, Moon, User, RefreshCw, AlertTriangle, Cpu, Menu, X } from 'lucide-react'
import { useAuth } from '../contexts/useAuth'
import { isAudited, isIaError } from '../constants/climaStatus'
import { fetchClimaRecords, saveUserAnalysis } from '../services/climaService'
import { useClimaFilters } from '../hooks/useClimaFilters'
import { ExportMetadataProvider } from '../context/ExportMetadataContext'
import { buildClimaRecordsCsv, buildExportFilename, formatActiveFiltersSummary } from '../utils/csvExport'
import { downloadBlobFile } from '../utils/exportHelpers'
import FilterBar from './FilterBar'
import TotalsLine from './TotalsLine'
import FrontLine from './synoptic/FrontLine'
import Isobars from './synoptic/Isobars'
import Logo from './brand/Logo'
import SaveAnalysisModal from './SaveAnalysisModal'
import Login from './Login'
import UserProfile from './UserProfile'
import LegalFooter from './LegalFooter'

const SpatialPanel = lazy(() => import('./SpatialPanel'))
const MassasClimaSection = lazy(() => import('./MassasClimaSection'))
const AnaliseRitmicaSection = lazy(() => import('./ritmica/AnaliseRitmicaSection'))
const DailySection = lazy(() => import('./DailySection'))
const AuditPanel = lazy(() => import('./AuditPanel'))
const ExploreSection = lazy(() => import('./ExploreSection'))
const AboutSection = lazy(() => import('./AboutSection'))

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem('climaweb-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // ignore storage access errors
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

const isNetworkFailure = (err) => {
  const code = err?.code || err?.status
  return err?.name === 'TypeError' || code === 'ENOTFOUND' || code === 'ECONNREFUSED' || code === 'FETCH_ERROR'
}

const NAV_SECTIONS = [
  { to: '/dashboard', label: 'Visão geral', desc: 'Predominância regional das massas de ar e síntese do recorte.', end: true },
  { to: '/dashboard/massas-clima', label: 'Massas × Clima', desc: 'Resposta das estações INMET e sazonalidade por massa de ar.' },
  { to: '/dashboard/analise-ritmica', label: 'Análise rítmica', desc: 'Marcha diária das variáveis meteorológicas por estação.' },
  { to: '/dashboard/dia-a-dia', label: 'Dia a dia', desc: 'Leitura sinótica diária, carta do INMET e estações por região.' },
  { to: '/dashboard/auditoria', label: 'Auditoria', desc: 'Validação humana da IA, intervalo de confiança e matriz de confusão.' },
  { to: '/dashboard/explorar', label: 'Explorar e exportar', desc: 'Tabela dinâmica multidimensional e exportação CSV.' },
  { to: '/dashboard/sobre', label: 'Sobre', desc: 'Metodologia, modelo de estação, glossário e créditos UnB / LCGEA.' }
]

function SkeletonSheet() {
  return (
    <div className="cw-skeleton-sheet" aria-busy="true" aria-label="Carregando registros">
      <div className="cw-skeleton-line" style={{ width: '42%', height: '20px' }} />
      <div className="cw-skeleton-line" style={{ height: '180px' }} />
      <div className="cw-skeleton-line" style={{ width: '68%' }} />
    </div>
  )
}

export default function ClimaDashboard() {
  const { role, session } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [allData, setAllData] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [errorInfo, setErrorInfo] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  const filters = useClimaFilters(allData)
  const {
    selectedYears,
    selectedRegions,
    selectedSeasons,
    selectedMetSeasons,
    selectedRecurringMonths,
    selectedMasses,
    selectedAuditStatuses,
    onlyDivergent,
    textSearch,
    startDate,
    endDate,
    needsOlderData,
    periodSummary,
    filteredData,
    handleResetFilters,
    handleLoadAnalysis
  } = filters

  const [dailySelectedDate, setDailySelectedDate] = useState('')
  const [dailyPageState, setDailyPageState] = useState({ key: '', page: 1 })
  const filterKey = location.search
  const dailyPage = dailyPageState.key === filterKey ? dailyPageState.page : 1
  const setDailyPage = (updater) => {
    setDailyPageState((prev) => {
      const current = prev.key === filterKey ? prev.page : 1
      const next = typeof updater === 'function' ? updater(current) : updater
      return { key: filterKey, page: next }
    })
  }

  const [showSaveAnalysisModal, setShowSaveAnalysisModal] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveErrorMsg, setSaveErrorMsg] = useState('')
  const [toastMsg, setToastMsg] = useState('')
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const firstMobileNavRef = useRef(null)
  const mobileMenuBtnRef = useRef(null)
  const navRef = useRef(null)
  const navLinkRefs = useRef({})
  const prevFrontLeftRef = useRef(null)
  const frontTravelTimerRef = useRef(null)
  const [frontIndicator, setFrontIndicator] = useState({
    left: 0,
    width: 44,
    ready: false,
    animate: false,
    travelling: false,
    direction: 'right'
  })

  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem('climaweb-theme', theme)
    } catch {
      // ignore storage quota/privacy errors
    }
  }, [theme])

  useEffect(() => {
    if (!mobileMenuOpen) return
    firstMobileNavRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false)
        mobileMenuBtnRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileMenuOpen])

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))

  const initialLoadedRef = useRef(false)
  const olderLoadedRef = useRef(false)
  const lastRefreshTriggerRef = useRef(0)

  useEffect(() => {
    const isRefresh = refreshTrigger !== lastRefreshTriggerRef.current
    const wantOlder = needsOlderData || olderLoadedRef.current
    if (!isRefresh && initialLoadedRef.current && (!wantOlder || olderLoadedRef.current)) {
      return
    }
    lastRefreshTriggerRef.current = refreshTrigger
    let cancelled = false

    const loadRecords = async () => {
      try {
        const dataList = await fetchClimaRecords({
          forceRefresh: isRefresh,
          includeOlder: wantOlder
        })
        if (!cancelled) {
          initialLoadedRef.current = true
          if (wantOlder) olderLoadedRef.current = true
          setAllData(dataList)
          setErrorInfo(null)
        }
      } catch (err) {
        console.error('Erro ao buscar dados do clima:', err)
        if (!cancelled) {
          setErrorInfo({
            code: err?.code || err?.status || null,
            message: err?.message || 'Erro desconhecido ao carregar dados.',
            isNetwork: isNetworkFailure(err)
          })
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    }

    loadRecords()

    return () => {
      cancelled = true
    }
  }, [refreshTrigger, needsOlderData])

  const handleRefresh = async () => {
    setRefreshing(true)
    setErrorInfo(null)
    setRefreshTrigger((prev) => prev + 1)
  }

  const handleClearAll = () => {
    handleResetFilters()
    setDailySelectedDate('')
    setDailyPageState({ key: '', page: 1 })
  }

  const handleSaveAnalysisSubmit = async ({ title, description }) => {
    setIsSaving(true)
    setSaveErrorMsg('')
    try {
      await saveUserAnalysis({
        userId: session?.user?.id,
        title,
        description,
        filters: {
          years: selectedYears,
          regions: selectedRegions,
          seasons: selectedSeasons,
          metSeasons: selectedMetSeasons,
          recurringMonths: selectedRecurringMonths,
          masses: selectedMasses,
          auditStatuses: selectedAuditStatuses,
          onlyDivergent,
          textSearch,
          startDate,
          endDate
        }
      })

      setShowSaveAnalysisModal(false)
      setToastMsg('Análise salva com sucesso! Você pode acessá-la no seu Perfil.')
    } catch (err) {
      console.error(err)
      setSaveErrorMsg('Erro ao salvar análise. Tente novamente.')
    } finally {
      setIsSaving(false)
    }
  }

  const periodStart = periodSummary?.start || ''
  const periodEnd = periodSummary?.end || ''

  const dateLimitsAll = useMemo(() => {
    if (allData.length === 0) return { min: '', max: '' }
    let min = ''
    let max = ''
    for (let i = 0; i < allData.length; i++) {
      const d = allData[i].data_exibicao
      if (!d) continue
      if (!min || d < min) min = d
      if (!max || d > max) max = d
    }
    return { min, max }
  }, [allData])

  const kpis = useMemo(() => {
    if (filteredData.length === 0) {
      return { total: 0, distinctDays: 0, auditedCount: 0, iaCorrectCount: 0, iaAccuracy: null }
    }

    const daysSet = new Set()
    let auditedCount = 0
    let iaCorrectCount = 0

    filteredData.forEach((item) => {
      if (item.data_exibicao) daysSet.add(item.data_exibicao)
      if (isAudited(item.status_informacao)) {
        auditedCount++
        if (!isIaError(item.status_informacao)) {
          iaCorrectCount++
        }
      }
    })

    const iaAccuracy = auditedCount > 0 ? (iaCorrectCount / auditedCount) * 100 : null

    return {
      total: filteredData.length,
      distinctDays: daysSet.size,
      auditedCount,
      iaAccuracy,
      iaCorrectCount
    }
  }, [filteredData])

  const handleExportCSV = (useFinalClassification) => {
    if (filteredData.length === 0) return
    const csvContent = buildClimaRecordsCsv(filteredData, { useFinalClassification })
    const periodSlug = periodStart && periodEnd ? `${periodStart}_a_${periodEnd}` : 'todo_periodo'
    const filename = buildExportFilename({
      section: 'explorar',
      description: useFinalClassification ? 'classificacao_final' : 'predicao_ia',
      period: periodSlug,
      ext: 'csv'
    })
    downloadBlobFile(csvContent, filename, 'text/csv;charset=utf-8;')
  }

  const currentSec = NAV_SECTIONS.find((s) =>
    s.end ? location.pathname === s.to || location.pathname === `${s.to}/` : location.pathname.startsWith(s.to)
  ) || NAV_SECTIONS[0]

  const measureFrontIndicator = useCallback((allowAnimate) => {
    const navEl = navRef.current
    const linkEl = navLinkRefs.current[currentSec.to]
    if (!navEl || !linkEl) return
    const navRect = navEl.getBoundingClientRect()
    const linkRect = linkEl.getBoundingClientRect()
    if (linkRect.width === 0) return

    const width = Math.max(36, Math.round(linkRect.width - 16))
    const left = Math.round(linkRect.left - navRect.left + navEl.scrollLeft + (linkRect.width - width) / 2)
    const prevLeft = prevFrontLeftRef.current
    const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (prevLeft === null) {
      prevFrontLeftRef.current = left
      setFrontIndicator({ left, width, ready: true, animate: false, travelling: false, direction: 'right' })
      return
    }

    const moved = Math.abs(left - prevLeft) > 1
    const direction = left < prevLeft ? 'left' : 'right'
    prevFrontLeftRef.current = left

    if (allowAnimate && moved && !reducedMotion) {
      if (frontTravelTimerRef.current) clearTimeout(frontTravelTimerRef.current)
      setFrontIndicator({ left, width, ready: true, animate: true, travelling: true, direction })
      frontTravelTimerRef.current = setTimeout(() => {
        setFrontIndicator((prev) => ({ ...prev, travelling: false }))
      }, 320)
    } else {
      setFrontIndicator((prev) => ({ ...prev, left, width, ready: true, animate: false, travelling: false }))
    }
  }, [currentSec.to])

  useEffect(() => {
    const id = requestAnimationFrame(() => measureFrontIndicator(true))
    return () => cancelAnimationFrame(id)
  }, [measureFrontIndicator])

  useEffect(() => {
    const onResize = () => measureFrontIndicator(false)
    window.addEventListener('resize', onResize)
    let ro = null
    if (typeof ResizeObserver !== 'undefined' && navRef.current) {
      ro = new ResizeObserver(() => measureFrontIndicator(false))
      ro.observe(navRef.current)
    }
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => measureFrontIndicator(false)).catch(() => {})
    }
    return () => {
      window.removeEventListener('resize', onResize)
      ro?.disconnect()
      if (frontTravelTimerRef.current) clearTimeout(frontTravelTimerRef.current)
    }
  }, [measureFrontIndicator])

  const exportMeta = useMemo(() => {
    const periodLabel = periodStart && periodEnd
      ? `${periodStart} a ${periodEnd}`
      : 'Todo o período'
    return {
      section: currentSec.label,
      periodStart,
      periodEnd,
      periodLabel,
      n: filteredData.length,
      auditedCount: kpis.auditedCount,
      auditedPct: filteredData.length > 0 ? (kpis.auditedCount / filteredData.length) * 100 : null,
      filtersSummary: formatActiveFiltersSummary({
        selectedYears,
        selectedRegions,
        selectedSeasons,
        selectedMasses,
        selectedAuditStatuses,
        onlyDivergent,
        textSearch,
        startDate,
        endDate
      })
    }
  }, [
    currentSec.label,
    periodStart,
    periodEnd,
    filteredData.length,
    kpis.auditedCount,
    selectedYears,
    selectedRegions,
    selectedSeasons,
    selectedMasses,
    selectedAuditStatuses,
    onlyDivergent,
    textSearch,
    startDate,
    endDate
  ])

  const renderDataSection = (element) => {
    if (loading) return <SkeletonSheet />
    if (errorInfo) return null
    if (filteredData.length === 0) {
      const suggestion = textSearch.trim()
        ? 'Remova ou altere o termo no campo Busca.'
        : selectedAuditStatuses.length > 0 || onlyDivergent
          ? 'Ajuste o campo Auditoria para incluir todos os status.'
          : 'Amplie o Período, Regiões ou Massas no cabeçalho de identificação acima.'
      return (
        <div className="cw-surface" style={{ padding: '36px 24px', textAlign: 'center', color: 'var(--ink-muted)' }}>
          <p style={{ color: 'var(--ink)', fontWeight: 500, marginBottom: '6px' }}>Nenhum registro corresponde aos filtros atuais.</p>
          <p style={{ fontSize: '0.875rem', marginBottom: '16px' }}>{suggestion}</p>
          <button type="button" onClick={handleClearAll} className="btn-secondary">
            Limpar filtros
          </button>
        </div>
      )
    }
    return element
  }

  return (
    <div className="cw-shell">
      {/* App Bar */}
      <header className="cw-header">
        <div className="cw-container cw-header-inner">
          <Link to={`/dashboard${location.search}`} className="cw-wordmark" aria-label="ClimaWeb">
            <Logo size={24} hideTextOnNarrow={true} />
          </Link>

          <nav ref={navRef} className="cw-nav" aria-label="Seções do painel">
            {NAV_SECTIONS.map((sec) => (
              <NavLink
                key={sec.to}
                ref={(el) => {
                  if (el) navLinkRefs.current[sec.to] = el
                }}
                to={`${sec.to}${location.search}`}
                end={sec.end}
                viewTransition
                className={({ isActive }) => `cw-nav-link ${isActive ? 'active' : ''}`}
              >
                <span>{sec.label}</span>
              </NavLink>
            ))}
            {frontIndicator.ready && (
              <div
                aria-hidden="true"
                className={`cw-nav-front-indicator ${frontIndicator.animate ? 'is-animated' : ''}`}
                style={{
                  transform: `translateX(${frontIndicator.left}px)`,
                  width: `${frontIndicator.width}px`
                }}
              >
                <FrontLine
                  width={frontIndicator.width}
                  direction={frontIndicator.direction}
                  travelling={frontIndicator.travelling}
                />
              </div>
            )}
          </nav>

          <div className="cw-header-actions no-print">
            <button
              ref={mobileMenuBtnRef}
              type="button"
              className="btn-secondary cw-mobile-menu-trigger"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-sections-sheet"
              onClick={() => setMobileMenuOpen((o) => !o)}
              style={{ padding: '6px 10px', fontSize: '0.8125rem' }}
            >
              {mobileMenuOpen ? <X size={15} /> : <Menu size={15} />}
              <span>Seções</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
              className="btn-secondary cw-desktop-theme-btn"
              style={{ padding: '6px 10px', fontSize: '0.8125rem' }}
            >
              {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              <span>{theme === 'light' ? 'Escuro' : 'Claro'}</span>
            </button>

            {role === 'guest' ? (
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="btn-primary"
                style={{ padding: '6px 12px', fontSize: '0.8125rem' }}
              >
                <User size={14} /> Entrar
              </button>
            ) : (
              <>
                {role === 'admin' && (
                  <Link
                    to="/monitor"
                    className="btn-secondary"
                    style={{ padding: '6px 10px', fontSize: '0.8125rem', textDecoration: 'none' }}
                  >
                    <Cpu size={14} /> Monitor VM
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="btn-primary"
                  style={{ padding: '6px 12px', fontSize: '0.8125rem' }}
                >
                  <User size={14} /> Minhas Análises
                </button>
              </>
            )}
          </div>
        </div>

        {/* Full-height push-down list for mobile sections (<=900px) */}
        {mobileMenuOpen && (
          <nav
            id="mobile-sections-sheet"
            aria-label="Seções do painel"
            className="cw-mobile-nav-sheet"
          >
            <div className="cw-container cw-mobile-nav-list">
              {NAV_SECTIONS.map((sec, idx) => (
                <NavLink
                  key={sec.to}
                  ref={idx === 0 ? firstMobileNavRef : undefined}
                  to={`${sec.to}${location.search}`}
                  end={sec.end}
                  viewTransition
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => `cw-nav-link ${isActive ? 'active' : ''}`}
                >
                  {({ isActive }) => (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', justifyContent: 'space-between', width: '100%' }}>
                      <span>{sec.label}</span>
                      {isActive && <FrontLine width={36} />}
                    </span>
                  )}
                </NavLink>
              ))}
              <div style={{ paddingTop: '8px', marginTop: '6px', borderTop: '1px solid var(--rule)' }}>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="btn-secondary"
                  style={{ width: '100%', justifyContent: 'flex-start' }}
                >
                  {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
                  <span>{theme === 'light' ? 'Alternar para tema escuro' : 'Alternar para tema claro'}</span>
                </button>
              </div>
            </div>
          </nav>
        )}
      </header>

      {/* Section Header Band with faint Isobars */}
      <div className="cw-section-band">
        <Isobars />
        <div className="cw-container cw-section-band-text">
          <h1 style={{ fontSize: '1.5rem', marginBottom: '2px' }}>{currentSec.label}</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>{currentSec.desc}</p>
        </div>
      </div>

      {/* Standard Sticky Filter Bar (hidden on Sobre where filters do not apply) */}
      {currentSec.to !== '/dashboard/sobre' && (
        <FilterBar
          filters={filters}
          dateLimitsAll={dateLimitsAll}
          filteredCount={filteredData.length}
          loading={loading}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onReset={handleClearAll}
          canSave={Boolean(session)}
          onOpenSaveModal={() => {
            setSaveErrorMsg('')
            setShowSaveAnalysisModal(true)
          }}
        />
      )}

      {/* Main Content */}
      <ExportMetadataProvider value={exportMeta}>
      <main className="cw-main">
        <div className="cw-container" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {toastMsg && (
            <div role="status" aria-live="polite" className="cw-surface" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderColor: 'var(--ink)', color: 'var(--ink)', fontSize: '0.875rem' }}>
              <span>{toastMsg}</span>
              <button type="button" onClick={() => setToastMsg('')} aria-label="Fechar aviso" className="btn-secondary" style={{ padding: '2px 8px' }}>
                &times;
              </button>
            </div>
          )}

          {errorInfo && (
            <div role="alert" className="cw-surface" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', borderColor: 'var(--stamp)', color: 'var(--stamp)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <AlertTriangle size={20} style={{ flexShrink: 0 }} />
                <div>
                  <strong style={{ fontSize: '0.9375rem' }}>Falha na conexão com o banco de dados</strong>
                  <p style={{ fontSize: '0.8125rem', marginTop: '2px', color: 'var(--ink-muted)' }}>
                    {errorInfo.isNetwork
                      ? 'Não foi possível alcançar o Supabase. Verifique a conexão e tente novamente.'
                      : errorInfo.message}
                  </p>
                </div>
              </div>
              <button type="button" onClick={handleRefresh} className="btn-secondary" style={{ whiteSpace: 'nowrap' }}>
                <RefreshCw size={14} /> Tentar novamente
              </button>
            </div>
          )}

          <div key={currentSec.to} className="cw-section-enter">
          <Routes>
            <Route
              index
              element={renderDataSection(
                <div className="cw-stack-lg">
                  <TotalsLine
                    total={kpis.total}
                    distinctDays={kpis.distinctDays}
                    periodStart={periodStart}
                    periodEnd={periodEnd}
                    auditedCount={kpis.auditedCount}
                    iaCorrectCount={kpis.iaCorrectCount}
                    iaAccuracy={kpis.iaAccuracy}
                  />
                  <Suspense fallback={<SkeletonSheet />}>
                    <SpatialPanel filteredData={filteredData} theme={theme} />
                  </Suspense>
                </div>
              )}
            />

            <Route
              path="massas-clima"
              element={renderDataSection(
                <Suspense fallback={<SkeletonSheet />}>
                  <MassasClimaSection filteredData={filteredData} selectedRegions={selectedRegions} theme={theme} />
                </Suspense>
              )}
            />

            <Route
              path="analise-ritmica"
              element={
                <Suspense fallback={<SkeletonSheet />}>
                  <AnaliseRitmicaSection
                    allData={allData}
                    theme={theme}
                    onOpenDayInDaily={(dateStr) => {
                      setDailySelectedDate(dateStr)
                      navigate(`/dashboard/dia-a-dia${location.search}`)
                    }}
                  />
                </Suspense>
              }
            />

            <Route
              path="dia-a-dia"
              element={renderDataSection(
                <Suspense fallback={<SkeletonSheet />}>
                  <DailySection
                    filteredData={filteredData}
                    dailySelectedDate={dailySelectedDate}
                    setDailySelectedDate={setDailySelectedDate}
                    dailyPage={dailyPage}
                    setDailyPage={setDailyPage}
                  />
                </Suspense>
              )}
            />

            <Route
              path="auditoria"
              element={
                <Suspense fallback={<SkeletonSheet />}>
                  <AuditPanel allData={allData} filteredData={filteredData} onRefreshData={handleRefresh} role={role} />
                </Suspense>
              }
            />

            <Route
              path="explorar"
              element={renderDataSection(
                <Suspense fallback={<SkeletonSheet />}>
                  <ExploreSection filteredData={filteredData} theme={theme} onExportCsv={handleExportCSV} />
                </Suspense>
              )}
            />

            <Route
              path="sobre"
              element={
                <Suspense fallback={<SkeletonSheet />}>
                  <AboutSection theme={theme} />
                </Suspense>
              }
            />

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
          </div>
        </div>
      </main>
      </ExportMetadataProvider>

      {showLoginModal && <Login onClose={() => setShowLoginModal(false)} />}

      {showProfileModal && (
        <UserProfile onClose={() => setShowProfileModal(false)} onLoadAnalysis={handleLoadAnalysis} />
      )}

      {showSaveAnalysisModal && (
        <SaveAnalysisModal
          isSaving={isSaving}
          errorMsg={saveErrorMsg}
          onClose={() => setShowSaveAnalysisModal(false)}
          onSubmit={handleSaveAnalysisSubmit}
        />
      )}
      <LegalFooter />
    </div>
  )
}
