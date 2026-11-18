import { useEffect, useRef, useState } from 'react'
import { Bookmark, ChevronDown, Filter, RefreshCw, Search, X } from 'lucide-react'
import FilterChips from './FilterChips'
import { GLOSSARIO } from '../constants/glossario'
import { getDomainLabel, getDomainShortLabel } from '../domain/climaticDomains'
import { MET_SEASONS, MONTH_OPTIONS } from '../domain/filters'
import { AUDIT_STATUS_OPTIONS } from '../constants/climaStatus'
import { fmtInt } from '../utils/format'

function useAnimatedCount(target) {
  const [display, setDisplay] = useState(target)
  const prevRef = useRef(target)

  useEffect(() => {
    const startVal = prevRef.current
    if (startVal === target) return

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (reduced) {
      prevRef.current = target
      const id = requestAnimationFrame(() => setDisplay(target))
      return () => cancelAnimationFrame(id)
    }

    const duration = 250
    const startTime = performance.now()
    let rafId = 0

    const tick = (now) => {
      const elapsed = now - startTime
      const t = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(Math.round(startVal + (target - startVal) * eased))
      if (t < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        prevRef.current = target
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [target])

  return display
}

export default function FilterBar({
  filters,
  dateLimitsAll,
  filteredCount,
  loading = false,
  refreshing,
  onRefresh,
  onReset,
  canSave,
  onOpenSaveModal
}) {
  const [openPopover, setOpenPopover] = useState(null)
  const [popoverCoords, setPopoverCoords] = useState({ top: 0, left: 0 })
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false)
  const barRef = useRef(null)
  const popoverRef = useRef(null)

  const animatedCount = useAnimatedCount(filteredCount)

  useEffect(() => {
    const handleOutside = (e) => {
      const inBar = barRef.current?.contains(e.target)
      const inPop = popoverRef.current?.contains(e.target)
      if (!inBar && !inPop) setOpenPopover(null)
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setOpenPopover(null)
        setMobileSheetOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [])

  const {
    selectedYears, setSelectedYears,
    selectedRegions, setSelectedRegions,
    selectedSeasons, setSelectedSeasons,
    selectedMetSeasons = [], setSelectedMetSeasons,
    selectedRecurringMonths = [], setSelectedRecurringMonths,
    selectedMasses, setSelectedMasses,
    selectedAuditStatuses, setSelectedAuditStatuses,
    onlyDivergent, setOnlyDivergent,
    textSearch, setTextSearch,
    startDate, setStartDate,
    endDate, setEndDate,
    dateRangeInvalid,
    exclusiveNotice,
    clearExclusiveNotice,
    filterOptions,
    handleToggleFilter
  } = filters

  const [draftSearch, setDraftSearch] = useState(null)
  const searchTimerRef = useRef(null)
  useEffect(() => () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
  }, [])
  const searchInputValue = draftSearch !== null ? draftSearch : textSearch
  const handleSearchChange = (val) => {
    setDraftSearch(val)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => {
      setTextSearch(val)
      setDraftSearch(null)
    }, 250)
  }
  const handleResetClick = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    setDraftSearch(null)
    onReset()
  }

  const openDropdown = (name, e) => {
    if (openPopover === name) {
      setOpenPopover(null)
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - 340))
    setPopoverCoords({ top: rect.bottom + 6, left })
    setOpenPopover(name)
  }

  const activeChips = []
  selectedYears.forEach((y) => activeChips.push({
    key: `y-${y}`,
    label: `Ano: ${y}`,
    onRemove: () => handleToggleFilter(y, selectedYears, setSelectedYears)
  }))
  if (startDate || endDate) {
    activeChips.push({
      key: 'range',
      label: `${startDate || '...'} → ${endDate || '...'}`,
      onRemove: () => { setStartDate(''); setEndDate('') }
    })
  }
  selectedRegions.forEach((r) => activeChips.push({
    key: `r-${r}`,
    label: `Domínio: ${getDomainShortLabel(r)}`,
    onRemove: () => handleToggleFilter(r, selectedRegions, setSelectedRegions)
  }))
  selectedSeasons.forEach((s) => activeChips.push({
    key: `s-${s}`,
    label: `Estação: ${s}`,
    onRemove: () => handleToggleFilter(s, selectedSeasons, setSelectedSeasons)
  }))
  selectedMetSeasons.forEach((ms) => {
    const opt = MET_SEASONS.find((o) => o.key === ms)
    activeChips.push({
      key: `ms-${ms}`,
      label: `Est. met.: ${opt?.label || ms}`,
      onRemove: () => handleToggleFilter(ms, selectedMetSeasons, setSelectedMetSeasons)
    })
  })
  selectedRecurringMonths.forEach((m) => {
    const opt = MONTH_OPTIONS.find((o) => o.key === m)
    activeChips.push({
      key: `mo-${m}`,
      label: `Mês: ${opt?.short || m}`,
      onRemove: () => handleToggleFilter(m, selectedRecurringMonths, setSelectedRecurringMonths)
    })
  })
  selectedMasses.forEach((m) => activeChips.push({
    key: `m-${m}`,
    label: `Massa: ${m}`,
    color: GLOSSARIO[m]?.cor,
    onRemove: () => handleToggleFilter(m, selectedMasses, setSelectedMasses)
  }))
  selectedAuditStatuses.forEach((st) => {
    const opt = AUDIT_STATUS_OPTIONS.find((o) => o.key === st)
    activeChips.push({
      key: `st-${st}`,
      label: `Status: ${opt?.label || st}`,
      onRemove: () => handleToggleFilter(st, selectedAuditStatuses, setSelectedAuditStatuses)
    })
  })
  if (onlyDivergent) {
    activeChips.push({
      key: 'div',
      label: 'IA divergiu do final',
      onRemove: () => setOnlyDivergent(false)
    })
  }
  if (textSearch.trim()) {
    activeChips.push({
      key: 'q',
      label: `Busca: "${textSearch.trim()}"`,
      onRemove: () => setTextSearch('')
    })
  }

  const renderPeriodContent = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <FilterChips
        label="Anos"
        options={filterOptions.years}
        selected={selectedYears}
        onToggle={(y) => handleToggleFilter(y, selectedYears, setSelectedYears)}
        maxHeight="110px"
      />
      <div className="cw-rule-top" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <span style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', fontWeight: 500 }}>Ou intervalo exato</span>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <input
            id="filter-start-date"
            aria-label="Data inicial"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="premium-input tabular-nums"
            style={{ fontSize: '0.8125rem', padding: '5px 8px' }}
            min={dateLimitsAll.min}
            max={dateLimitsAll.max}
          />
          <span style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>→</span>
          <input
            id="filter-end-date"
            aria-label="Data final"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="premium-input tabular-nums"
            style={{ fontSize: '0.8125rem', padding: '5px 8px' }}
            min={dateLimitsAll.min}
            max={dateLimitsAll.max}
          />
        </div>
        {dateRangeInvalid && (
          <div role="alert" style={{ fontSize: '0.8125rem', color: 'var(--warm)' }}>
            A data inicial deve ser anterior ou igual à data final.
          </div>
        )}
      </div>
      <div className="cw-rule-top">
        <FilterChips
          label="Meses recorrentes (todos os anos)"
          options={MONTH_OPTIONS.map((m) => m.key)}
          selected={selectedRecurringMonths}
          onToggle={(m) => handleToggleFilter(m, selectedRecurringMonths, setSelectedRecurringMonths)}
          formatOptionLabel={(k) => MONTH_OPTIONS.find((m) => m.key === k)?.short || k}
        />
      </div>
    </div>
  )

  const renderAuditContent = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <FilterChips
        label="Status de auditoria"
        options={AUDIT_STATUS_OPTIONS.map((o) => o.key)}
        selected={selectedAuditStatuses}
        onToggle={(k) => handleToggleFilter(k, selectedAuditStatuses, setSelectedAuditStatuses)}
      />
      <div style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
        ia = 100% IA · validado = Validado · corrigido = Corrigido
      </div>
      <label className="cw-check">
        <input
          type="checkbox"
          checked={onlyDivergent}
          onChange={(e) => setOnlyDivergent(e.target.checked)}
        />
        <span>IA divergiu da classificação final</span>
      </label>
    </div>
  )

  return (
    <div ref={barRef} className="cw-filter-bar no-print">
      <div className="cw-container">
        {/* Desktop Standard Filter Bar */}
        <div className="cw-filter-desktop-bar">
          <div className="cw-filter-row">
            <button
              type="button"
              className="btn-secondary"
              aria-expanded={openPopover === 'periodo'}
              onClick={(e) => openDropdown('periodo', e)}
              style={{ fontSize: '0.8125rem', padding: '6px 10px' }}
            >
              Período {(selectedYears.length > 0 || startDate || endDate || selectedRecurringMonths.length > 0) ? '•' : ''} <ChevronDown size={14} />
            </button>

            <button
              type="button"
              className="btn-secondary"
              aria-expanded={openPopover === 'regioes'}
              onClick={(e) => openDropdown('regioes', e)}
              style={{ fontSize: '0.8125rem', padding: '6px 10px' }}
            >
              Regiões {selectedRegions.length > 0 ? `(${selectedRegions.length})` : ''} <ChevronDown size={14} />
            </button>

            <button
              type="button"
              className="btn-secondary"
              aria-expanded={openPopover === 'estacoes'}
              onClick={(e) => openDropdown('estacoes', e)}
              style={{ fontSize: '0.8125rem', padding: '6px 10px' }}
            >
              Estações do ano {(selectedSeasons.length + selectedMetSeasons.length) > 0 ? `(${selectedSeasons.length + selectedMetSeasons.length})` : ''} <ChevronDown size={14} />
            </button>

            <button
              type="button"
              className="btn-secondary"
              aria-expanded={openPopover === 'massas'}
              onClick={(e) => openDropdown('massas', e)}
              style={{ fontSize: '0.8125rem', padding: '6px 10px' }}
            >
              Massas {selectedMasses.length > 0 ? `(${selectedMasses.length})` : ''} <ChevronDown size={14} />
            </button>

            <button
              type="button"
              className="btn-secondary"
              aria-expanded={openPopover === 'auditoria'}
              onClick={(e) => openDropdown('auditoria', e)}
              style={{ fontSize: '0.8125rem', padding: '6px 10px' }}
            >
              Auditoria {(selectedAuditStatuses.length > 0 || onlyDivergent) ? '•' : ''} <ChevronDown size={14} />
            </button>

            <div style={{ position: 'relative', flex: '1 1 190px', minWidth: '160px', maxWidth: '260px' }}>
              <label htmlFor="filter-text-search" style={{ position: 'absolute', left: '-9999px' }}>Busca na descrição</label>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)', pointerEvents: 'none' }} />
              <input
                id="filter-text-search"
                type="text"
                placeholder="Buscar na descrição..."
                value={searchInputValue}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="premium-input"
                style={{ paddingLeft: '30px', paddingTop: '5px', paddingBottom: '5px', fontSize: '0.8125rem' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
              <span className="tabular-nums" aria-live="polite" aria-busy={loading} style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--ink)' }}>
                {loading ? '— registros' : `${fmtInt(animatedCount)} registros`}
              </span>

              {canSave && (
                <button type="button" onClick={onOpenSaveModal} className="btn-secondary" style={{ fontSize: '0.8125rem', padding: '6px 10px' }}>
                  <Bookmark size={14} /> Salvar
                </button>
              )}

              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                aria-label="Atualizar dados"
                className="btn-secondary"
                style={{ fontSize: '0.8125rem', padding: '6px 10px' }}
              >
                <RefreshCw size={14} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
              </button>

              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetClick}
                  className="btn-secondary"
                  style={{ fontSize: '0.8125rem', padding: '6px 12px', marginLeft: '8px' }}
                >
                  Limpar
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile <=640px Bar */}
        <div className="cw-filter-mobile-bar">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setMobileSheetOpen(true)}
            style={{ fontSize: '0.875rem', padding: '6px 12px' }}
          >
            <Filter size={14} /> Filtros ({activeChips.length})
          </button>

          <span className="tabular-nums" aria-live="polite" aria-busy={loading} style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--ink)' }}>
            {loading ? '— registros' : `${fmtInt(animatedCount)} registros`}
          </span>
        </div>

        {/* Active removable chips */}
        {activeChips.length > 0 && (
          <div className="cw-filter-meta-row">
            <div className="cw-active-chips">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  aria-label={`Remover filtro ${chip.label}`}
                  className="cw-active-chip"
                >
                  {chip.color && (
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: chip.color, display: 'inline-block' }} />
                  )}
                  <span>{chip.label}</span>
                  <X size={12} />
                </button>
              ))}
            </div>
          </div>
        )}

        {exclusiveNotice && (
          <div
            role="status"
            style={{
              marginTop: '6px',
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid var(--rule-strong)',
              background: 'var(--sheet)',
              fontSize: '0.8125rem',
              color: 'var(--ink)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px'
            }}
          >
            <span>{exclusiveNotice}</span>
            <button
              type="button"
              onClick={clearExclusiveNotice}
              aria-label="Fechar aviso"
              className="btn-secondary"
              style={{ padding: '2px 6px', minHeight: '24px', fontSize: '0.75rem' }}
            >
              <X size={12} />
            </button>
          </div>
        )}
      </div>

      {/* Fixed-position Desktop Popover */}
      {openPopover && (
        <div
          ref={popoverRef}
          className="cw-popover"
          role="dialog"
          aria-label={`Filtro ${openPopover}`}
          style={{ top: `${popoverCoords.top}px`, left: `${popoverCoords.left}px` }}
        >
          {openPopover === 'periodo' && renderPeriodContent()}
          {openPopover === 'regioes' && (
            <FilterChips
              label="Domínios climáticos (Mendonça, 2007)"
              options={filterOptions.regions}
              selected={selectedRegions}
              onToggle={(r) => handleToggleFilter(r, selectedRegions, setSelectedRegions)}
              formatOptionLabel={getDomainLabel}
            />
          )}
          {openPopover === 'estacoes' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <FilterChips
                label="Estações do ano"
                options={filterOptions.seasons}
                selected={selectedSeasons}
                onToggle={(s) => handleToggleFilter(s, selectedSeasons, setSelectedSeasons)}
              />
              <div className="cw-rule-top">
                <FilterChips
                  label="Estação meteorológica"
                  options={MET_SEASONS.map((m) => m.key)}
                  selected={selectedMetSeasons}
                  onToggle={(ms) => handleToggleFilter(ms, selectedMetSeasons, setSelectedMetSeasons)}
                  formatOptionLabel={(k) => MET_SEASONS.find((m) => m.key === k)?.label || k}
                />
              </div>
            </div>
          )}
          {openPopover === 'massas' && (
            <FilterChips
              label="Massas de ar"
              options={filterOptions.masses}
              selected={selectedMasses}
              onToggle={(m) => handleToggleFilter(m, selectedMasses, setSelectedMasses)}
              getChipColors={(m, isActive) => ({
                borderColor: isActive ? 'var(--accent)' : 'var(--rule-strong)',
                backgroundColor: isActive ? 'var(--accent)' : 'var(--sheet)',
                color: isActive ? 'var(--accent-ink)' : 'var(--ink)',
                dotColor: GLOSSARIO[m]?.cor || '#9AA0A6'
              })}
            />
          )}
          {openPopover === 'auditoria' && renderAuditContent()}
        </div>
      )}

      {/* Mobile Full-Height Filter Sheet */}
      {mobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filtros"
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'var(--sheet)', overflowY: 'auto',
            padding: '16px', display: 'flex', flexDirection: 'column', gap: '18px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--rule-strong)', paddingBottom: '10px' }}>
            <strong style={{ fontSize: '1rem' }}>Filtros ({activeChips.length})</strong>
            <button type="button" onClick={() => setMobileSheetOpen(false)} aria-label="Fechar filtros" className="btn-secondary" style={{ padding: '6px 10px' }}>
              <X size={16} />
            </button>
          </div>

          {renderPeriodContent()}

          <FilterChips
            label="Domínios climáticos (Mendonça, 2007)"
            options={filterOptions.regions}
            selected={selectedRegions}
            onToggle={(r) => handleToggleFilter(r, selectedRegions, setSelectedRegions)}
            formatOptionLabel={getDomainLabel}
          />
          <FilterChips
            label="Estações do ano"
            options={filterOptions.seasons}
            selected={selectedSeasons}
            onToggle={(s) => handleToggleFilter(s, selectedSeasons, setSelectedSeasons)}
          />
          <FilterChips
            label="Estação meteorológica"
            options={MET_SEASONS.map((m) => m.key)}
            selected={selectedMetSeasons}
            onToggle={(ms) => handleToggleFilter(ms, selectedMetSeasons, setSelectedMetSeasons)}
            formatOptionLabel={(k) => MET_SEASONS.find((m) => m.key === k)?.label || k}
          />
          <FilterChips
            label="Massas de ar"
            options={filterOptions.masses}
            selected={selectedMasses}
            onToggle={(m) => handleToggleFilter(m, selectedMasses, setSelectedMasses)}
            getChipColors={(m, isActive) => ({
              borderColor: isActive ? 'var(--accent)' : 'var(--rule-strong)',
              backgroundColor: isActive ? 'var(--accent)' : 'var(--sheet)',
              color: isActive ? 'var(--accent-ink)' : 'var(--ink)',
              dotColor: GLOSSARIO[m]?.cor || '#9AA0A6'
            })}
          />

          {renderAuditContent()}

          <div>
            <label htmlFor="mobile-filter-search" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', display: 'block', marginBottom: '4px' }}>Busca na descrição</label>
            <input
              id="mobile-filter-search"
              type="text"
              value={searchInputValue}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Buscar na descrição..."
              className="premium-input"
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--rule)' }}>
            <button type="button" onClick={handleResetClick} className="btn-secondary" style={{ flex: 1 }}>Limpar</button>
            <button type="button" onClick={() => setMobileSheetOpen(false)} className="btn-primary" style={{ flex: 1 }}>Concluído (aplicado ao vivo)</button>
          </div>
        </div>
      )}
    </div>
  )
}
