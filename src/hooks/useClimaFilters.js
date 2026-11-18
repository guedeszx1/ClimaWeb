import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GLOSSARIO, normalizeMass } from '../constants/glossario'
import {
  applyExclusiveRules,
  computePeriodMinMax,
  enrichRecord,
  filterRecords,
  parseFiltersFromSearchParams,
  serializeFiltersToSearchParams
} from '../domain/filters'
import { getDefault24MonthCutoff } from '../services/climaService'

const BASE_AVAILABLE_YEARS = [2021, 2022, 2023, 2024, 2025]

export function useClimaFilters(allData = []) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [exclusiveNotice, setExclusiveNotice] = useState('')

  const filterState = useMemo(() => parseFiltersFromSearchParams(searchParams), [searchParams])
  const {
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
  } = filterState

  const applyFilterChange = useCallback(
    (key, value) => {
      setSearchParams(
        (prev) => {
          const current = parseFiltersFromSearchParams(prev)
          const { nextState, clearedNotice } = applyExclusiveRules(current, key, value)
          if (clearedNotice) {
            setExclusiveNotice(clearedNotice)
          }
          return serializeFiltersToSearchParams(nextState, prev)
        },
        { replace: true }
      )
    },
    [setSearchParams]
  )

  const setSelectedYears = useCallback((v) => applyFilterChange('years', v), [applyFilterChange])
  const setSelectedRegions = useCallback((v) => applyFilterChange('regions', v), [applyFilterChange])
  const setSelectedSeasons = useCallback((v) => applyFilterChange('seasons', v), [applyFilterChange])
  const setSelectedMetSeasons = useCallback((v) => applyFilterChange('metSeasons', v), [applyFilterChange])
  const setSelectedRecurringMonths = useCallback((v) => applyFilterChange('recurringMonths', v), [applyFilterChange])
  const setSelectedMasses = useCallback((v) => applyFilterChange('masses', v), [applyFilterChange])
  const setSelectedAuditStatuses = useCallback((v) => applyFilterChange('auditStatuses', v), [applyFilterChange])
  const setOnlyDivergent = useCallback((v) => applyFilterChange('onlyDivergent', Boolean(v)), [applyFilterChange])
  const setTextSearch = useCallback((v) => applyFilterChange('textSearch', v), [applyFilterChange])
  const setStartDate = useCallback((v) => applyFilterChange('startDate', v), [applyFilterChange])
  const setEndDate = useCallback((v) => applyFilterChange('endDate', v), [applyFilterChange])

  const filterOptions = useMemo(() => {
    const years = new Set(BASE_AVAILABLE_YEARS)
    const regions = new Set()
    const seasons = new Set()
    const masses = new Set()

    allData.forEach((raw) => {
      const item = raw._enriched ? raw : enrichRecord(raw)
      if (item._year) years.add(item._year)
      if (item.regiao) regions.add(item.regiao)
      if (item.estacao) seasons.add(item.estacao)
      masses.add(item._normFinal || normalizeMass(item.massa_de_ar_final))
    })

    const orderedMasses = Object.keys(GLOSSARIO).filter((m) => masses.has(m))

    return {
      years: [...years].sort((a, b) => b - a),
      regions: [...regions].sort(),
      seasons: [...seasons].sort(),
      masses: orderedMasses
    }
  }, [allData])

  const dateRangeInvalid = Boolean(startDate && endDate && startDate > endDate)

  const cutoff24m = useMemo(() => getDefault24MonthCutoff(), [])
  const cutoffYear = Number(cutoff24m.slice(0, 4))

  const needsOlderData = useMemo(() => {
    if (selectedYears.some((y) => y < cutoffYear)) return true
    if (startDate && startDate < cutoff24m) return true
    return false
  }, [selectedYears, startDate, cutoff24m, cutoffYear])

  const filteredData = useMemo(
    () => filterRecords(allData, filterState),
    [allData, filterState]
  )

  const handleToggleFilter = useCallback((item, selectedList, setter) => {
    if (selectedList.includes(item)) {
      setter(selectedList.filter((x) => x !== item))
    } else {
      setter([...selectedList, item])
    }
  }, [])

  const handleResetFilters = useCallback(() => {
    setExclusiveNotice('')
    setSearchParams(serializeFiltersToSearchParams({}, searchParams), { replace: true })
  }, [searchParams, setSearchParams])

  const handleLoadAnalysis = useCallback(
    (filters) => {
      if (!filters) return
      setExclusiveNotice('')
      const nextState = {
        years: filters.years || [],
        startDate: filters.years?.length ? '' : (filters.startDate || ''),
        endDate: filters.years?.length ? '' : (filters.endDate || ''),
        regions: filters.regions || [],
        seasons: filters.seasons || [],
        metSeasons: filters.metSeasons || [],
        recurringMonths: filters.recurringMonths || [],
        masses: filters.masses || [],
        auditStatuses: filters.auditStatuses || [],
        onlyDivergent: Boolean(filters.onlyDivergent),
        textSearch: filters.textSearch || ''
      }
      setSearchParams(serializeFiltersToSearchParams(nextState, searchParams), { replace: true })
    },
    [searchParams, setSearchParams]
  )

  const periodSummary = useMemo(
    () => computePeriodMinMax(filteredData).summary,
    [filteredData]
  )

  return {
    selectedYears, setSelectedYears,
    selectedRegions, setSelectedRegions,
    selectedSeasons, setSelectedSeasons,
    selectedMetSeasons, setSelectedMetSeasons,
    selectedRecurringMonths, setSelectedRecurringMonths,
    selectedMasses, setSelectedMasses,
    selectedAuditStatuses, setSelectedAuditStatuses,
    onlyDivergent, setOnlyDivergent,
    textSearch, setTextSearch,
    startDate, setStartDate,
    endDate, setEndDate,
    dateRangeInvalid,
    needsOlderData,
    exclusiveNotice,
    clearExclusiveNotice: () => setExclusiveNotice(''),
    filterOptions,
    filteredData,
    periodSummary,
    handleToggleFilter,
    handleResetFilters,
    handleLoadAnalysis
  }
}
